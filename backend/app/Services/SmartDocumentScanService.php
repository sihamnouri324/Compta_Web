<?php

namespace App\Services;

use App\Models\SmartDocumentScan;
use Carbon\Carbon;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class SmartDocumentScanService
{
    public function analyze(?UploadedFile $file, ?string $ocrText, ?string $sourceType = 'upload'): array
    {
        $storedPath = $file?->store('smart-scans', 'public');
        $originalName = $file?->getClientOriginalName();
        $mimeType = $file?->getMimeType();

        $text = trim((string) $ocrText);

        if ($text === '' && $file && Str::startsWith((string) $mimeType, 'text/')) {
            $text = trim((string) file_get_contents($file->getRealPath()));
        }

        $analysisText = trim(collect([
            $originalName,
            $text,
        ])->filter()->implode("\n"));

        $documentType = $this->detectDocumentType($analysisText);
        $reference = $this->extractReference($analysisText);
        $documentDate = $this->extractDate($analysisText);
        $amountTtc = $this->extractAmountByKeywords($analysisText, ['ttc', 'total ttc', 'montant ttc', 'total']);
        $amountHt = $this->extractAmountByKeywords($analysisText, ['ht', 'hors taxe', 'montant ht']);
        $tvaAmount = $this->extractAmountByKeywords($analysisText, ['tva', 'taxe']);
        $paymentMethod = $this->extractPaymentMethod($analysisText);
        $companyName = $this->extractCompanyName($analysisText, $documentType);

        if ($amountHt === null && $amountTtc !== null && $tvaAmount !== null) {
            $amountHt = round($amountTtc - $tvaAmount, 2);
        }

        if ($amountTtc === null && $amountHt !== null && $tvaAmount !== null) {
            $amountTtc = round($amountHt + $tvaAmount, 2);
        }

        $targetModel = $documentType === SmartDocumentScan::TYPE_VENTE
            ? SmartDocumentScan::TARGET_INVOICE
            : SmartDocumentScan::TARGET_EXPENSE;

        $meta = [
            'suggested_category' => $this->suggestExpenseCategory($analysisText, $documentType),
            'keywords' => $this->matchedKeywords($analysisText),
            'suggested_item_description' => $this->suggestItemDescription($documentType, $companyName, $reference),
        ];

        return [
            'document_type' => $documentType,
            'source_type' => $sourceType ?: 'upload',
            'status' => SmartDocumentScan::STATUS_ANALYZED,
            'target_model' => $targetModel,
            'original_name' => $originalName,
            'mime_type' => $mimeType,
            'file_path' => $storedPath,
            'ocr_text' => $text ?: null,
            'reference_number' => $reference,
            'company_name' => $companyName,
            'document_date' => $documentDate,
            'amount_ht' => $amountHt,
            'tva_amount' => $tvaAmount,
            'amount_ttc' => $amountTtc,
            'payment_method' => $paymentMethod,
            'confidence_score' => $this->computeConfidence([
                'document_type' => $documentType,
                'reference_number' => $reference,
                'company_name' => $companyName,
                'document_date' => $documentDate,
                'amount_ht' => $amountHt,
                'tva_amount' => $tvaAmount,
                'amount_ttc' => $amountTtc,
                'payment_method' => $paymentMethod,
            ]),
            'meta' => $meta,
        ];
    }

    private function detectDocumentType(string $text): string
    {
        $normalized = Str::lower($text);

        $scores = [
            SmartDocumentScan::TYPE_VENTE => ['facture client', 'vente', 'client', 'sales invoice', 'invoice client'],
            SmartDocumentScan::TYPE_ACHAT => ['facture fournisseur', 'fournisseur', 'achat', 'purchase', 'supplier'],
            SmartDocumentScan::TYPE_CNSS => ['cnss', 'cotisation', 'securite sociale', 'sociale'],
            SmartDocumentScan::TYPE_BANQUE => ['banque', 'releve', 'virement', 'bank statement', 'rib'],
        ];

        $bestType = SmartDocumentScan::TYPE_AUTRE;
        $bestScore = 0;

        foreach ($scores as $type => $keywords) {
            $score = 0;
            foreach ($keywords as $keyword) {
                if (Str::contains($normalized, $keyword)) {
                    $score++;
                }
            }

            if ($score > $bestScore) {
                $bestScore = $score;
                $bestType = $type;
            }
        }

        return $bestType;
    }

    private function extractReference(string $text): ?string
    {
        $patterns = [
            '/(?:facture|invoice|ref(?:erence)?|n(?:umero|o)?)[\s#:.-]*([A-Z0-9\/\-_]{3,})/iu',
            '/(?:piece|document)[\s#:.-]*([A-Z0-9\/\-_]{3,})/iu',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                return trim($matches[1]);
            }
        }

        return null;
    }

    private function extractDate(string $text): ?string
    {
        if (preg_match('/\b(\d{4}-\d{2}-\d{2})\b/', $text, $matches)) {
            return $matches[1];
        }

        if (preg_match('/\b(\d{2}[\/\-]\d{2}[\/\-]\d{4})\b/', $text, $matches)) {
            $normalized = str_replace('/', '-', $matches[1]);

            try {
                return Carbon::createFromFormat('d-m-Y', $normalized)->toDateString();
            } catch (\Throwable) {
                return null;
            }
        }

        return null;
    }

    private function extractAmountByKeywords(string $text, array $keywords): ?float
    {
        foreach ($keywords as $keyword) {
            $pattern = '/'.preg_quote($keyword, '/').'[^\d]{0,15}(\d{1,3}(?:[ .]?\d{3})*(?:[,.]\d{2})|\d+(?:[,.]\d{2})?)/iu';
            if (preg_match($pattern, Str::lower($text), $matches)) {
                return $this->toMoney($matches[1]);
            }
        }

        return null;
    }

    private function extractPaymentMethod(string $text): ?string
    {
        $normalized = Str::lower($text);
        $map = [
            'virement' => ['virement', 'transfer'],
            'cheque' => ['cheque', 'chq'],
            'carte' => ['carte', 'card'],
            'especes' => ['especes', 'cash'],
            'prelevement' => ['prelevement'],
        ];

        foreach ($map as $label => $keywords) {
            foreach ($keywords as $keyword) {
                if (Str::contains($normalized, $keyword)) {
                    return $label;
                }
            }
        }

        return null;
    }

    private function extractCompanyName(string $text, string $documentType): ?string
    {
        $patterns = [
            '/(?:societe|société|client|fournisseur|banque)[\s:.-]+([^\n\r]{3,60})/iu',
            '/(?:raison sociale|beneficiaire|bénéficiaire)[\s:.-]+([^\n\r]{3,60})/iu',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $text, $matches)) {
                return $this->cleanCompanyName($matches[1]);
            }
        }

        $lines = preg_split('/\r\n|\r|\n/', $text) ?: [];
        foreach ($lines as $line) {
            $candidate = trim($line);
            if (
                Str::length($candidate) >= 4 &&
                Str::length($candidate) <= 60 &&
                preg_match('/[A-Za-z]/', $candidate) &&
                ! preg_match('/\d{2}[\/\-]\d{2}[\/\-]\d{4}/', $candidate)
            ) {
                return $this->cleanCompanyName($candidate);
            }
        }

        return $documentType === SmartDocumentScan::TYPE_BANQUE ? 'Banque' : null;
    }

    private function cleanCompanyName(string $value): string
    {
        $cleaned = preg_replace('/^(societe|société|client|fournisseur|banque|raison sociale|beneficiaire|bénéficiaire)\s*[:\-]?\s*/iu', '', trim($value)) ?? trim($value);
        return trim($cleaned, " \t\n\r\0\x0B-:");
    }

    private function suggestExpenseCategory(string $text, string $documentType): string
    {
        if ($documentType === SmartDocumentScan::TYPE_CNSS) {
            return 'impots';
        }

        if ($documentType === SmartDocumentScan::TYPE_BANQUE) {
            return 'services';
        }

        $normalized = Str::lower($text);
        $map = [
            'transport' => ['transport', 'carburant', 'taxi'],
            'materiel' => ['materiel', 'ordinateur', 'imprimante', 'equipement'],
            'logiciel' => ['logiciel', 'licence', 'saas', 'hosting'],
            'loyer' => ['loyer', 'rent'],
            'salaires' => ['salaire', 'paie'],
            'marketing' => ['marketing', 'publicite', 'ads'],
            'fournitures' => ['fourniture', 'papier', 'bureau'],
            'services' => ['service', 'maintenance', 'consulting', 'banque'],
            'impots' => ['tva', 'impot', 'taxe', 'cnss'],
        ];

        foreach ($map as $category => $keywords) {
            foreach ($keywords as $keyword) {
                if (Str::contains($normalized, $keyword)) {
                    return $category;
                }
            }
        }

        return 'autres';
    }

    private function suggestItemDescription(string $documentType, ?string $companyName, ?string $reference): string
    {
        $prefix = match ($documentType) {
            SmartDocumentScan::TYPE_VENTE => 'Vente scannee',
            SmartDocumentScan::TYPE_ACHAT => 'Achat scanne',
            SmartDocumentScan::TYPE_CNSS => 'Declaration CNSS',
            SmartDocumentScan::TYPE_BANQUE => 'Operation bancaire',
            default => 'Document scanne',
        };

        return trim(collect([$prefix, $companyName, $reference])->filter()->implode(' - '));
    }

    private function matchedKeywords(string $text): array
    {
        $keywords = ['facture', 'client', 'fournisseur', 'cnss', 'banque', 'tva', 'ttc', 'ht', 'virement', 'cheque'];
        $normalized = Str::lower($text);

        return collect($keywords)
            ->filter(fn ($keyword) => Str::contains($normalized, $keyword))
            ->values()
            ->all();
    }

    private function computeConfidence(array $fields): float
    {
        $score = 0;

        foreach (['reference_number', 'company_name', 'document_date', 'amount_ht', 'tva_amount', 'amount_ttc', 'payment_method'] as $key) {
            if (Arr::get($fields, $key) !== null) {
                $score += 12;
            }
        }

        if (($fields['document_type'] ?? SmartDocumentScan::TYPE_AUTRE) !== SmartDocumentScan::TYPE_AUTRE) {
            $score += 16;
        }

        return min(100, $score);
    }

    private function toMoney(string $value): ?float
    {
        $normalized = str_replace(' ', '', trim($value));
        $normalized = preg_replace('/(?<=\d)\.(?=\d{3}\b)/', '', $normalized) ?? $normalized;
        $normalized = str_replace(',', '.', $normalized);

        return is_numeric($normalized) ? round((float) $normalized, 2) : null;
    }
}

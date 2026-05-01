<table border="1">
    <tr>
        <th colspan="4">Facture <?php echo e($invoice->invoice_number); ?></th>
    </tr>
    <tr>
        <td>Client</td>
        <td colspan="3"><?php echo e($invoice->client->name); ?></td>
    </tr>
    <tr>
        <td>Date</td>
        <td><?php echo e($invoice->date?->format('Y-m-d')); ?></td>
        <td>Statut</td>
        <td><?php echo e($invoice->status); ?></td>
    </tr>
    <tr>
        <th>Description</th>
        <th>Quantite</th>
        <th>Prix unitaire</th>
        <th>Total</th>
    </tr>
    <?php $__currentLoopData = $invoice->items; $__env->addLoop($__currentLoopData); foreach($__currentLoopData as $item): $__env->incrementLoopIndices(); $loop = $__env->getLastLoop(); ?>
    <tr>
        <td><?php echo e($item->description); ?></td>
        <td><?php echo e($item->quantity); ?></td>
        <td><?php echo e($item->unit_price); ?></td>
        <td><?php echo e($item->total); ?></td>
    </tr>
    <?php endforeach; $__env->popLoop(); $loop = $__env->getLastLoop(); ?>
    <tr>
        <td colspan="3">Total HT</td>
        <td><?php echo e($invoice->total_ht); ?></td>
    </tr>
    <tr>
        <td colspan="3">TVA</td>
        <td><?php echo e($invoice->tva_amount); ?></td>
    </tr>
    <tr>
        <td colspan="3">Total TTC</td>
        <td><?php echo e($invoice->total_ttc); ?></td>
    </tr>
</table>
<?php /**PATH C:\Project\comptaweb\backend\resources\views/invoices/excel.blade.php ENDPATH**/ ?>
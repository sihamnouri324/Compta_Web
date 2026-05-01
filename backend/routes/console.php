<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('app:health', function () {
    $this->comment('COMPTAWeb is healthy.');
});

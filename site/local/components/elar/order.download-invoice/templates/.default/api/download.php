<?php

$image = strtr($_POST['image'], ['data:image/jpeg;base64,' => '']);

if($image) {

    $image = base64_decode($image);
    $file = $_SERVER['DOCUMENT_ROOT'] . '/upload/invoices/' . $_POST['orderId'] . '.jpeg';

    if(file_exists($file)) unlink($file);
    file_put_contents($file, $image);
}

echo json_encode([
    'url'  => '/upload/invoices/' . $_POST['orderId'] . '.jpeg?v=' . time(),
    'name' => $_POST['orderId'] . '.jpeg',
]);
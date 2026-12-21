<?php

if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();

CModule::IncludeModule("sale");

if($_GET['ORDER_ID']) {
    $orderId = explode('-', $_GET['ORDER_ID'])[0];
}

// Получаем информацию о заказе
$order = CSaleOrder::GetByID($orderId);

if ($order['PAY_SYSTEM_ID'] == 7) {

    $orderId = strtr($_GET['ORDER_ID'], ['/' => '-']);

    $arResult['orderDataId'] = $orderId;

}


$this->IncludeComponentTemplate();
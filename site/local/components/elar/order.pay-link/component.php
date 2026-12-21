<?php

if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();


function getOrderUrl()
{
    $url = explode('?', $_SERVER['REQUEST_URI'])[0];

    return $_SERVER['SERVER_NAME'] . $url;
}

function getOrder($url)
{
    CModule::IncludeModule('sale');

    $dbRes = \Bitrix\Sale\Order::getList([
        'select' => ['ID'],
        'filter' => [
            'PROPERTY.ORDER_PROPS_ID' => 154,
            'PROPERTY.VALUE' => $url,
        ],
        'order' => ['ID' => 'DESC']
    ]);

    $order = $dbRes->Fetch();

    if (!$order) {
        $dbRes = \Bitrix\Sale\Order::getList([
            'select' => ['ID'],
            'filter' => [
                'PROPERTY.ORDER_PROPS_ID' => 153,
                'PROPERTY.VALUE' => $url,
            ],
            'order' => ['ID' => 'DESC']
        ]);

        $order = $dbRes->Fetch();
    }

    $order = CSaleOrder::GetByID($order['ID']);

    return $order;

}

function handlePaymentRedirect($order)
{
    if ($order['PAY_SYSTEM_ID'] != 1 and $order['PAYED'] == 'N') {

        $url = '/order/?userId=' . $order['USER_ID'] . '&tkn=' . md5($order['USER_ID'] . '89302778200') . '&ORDER_ID=' . $order['ACCOUNT_NUMBER'];

        LocalRedirect($url);
        exit();
    }
}

$url = getOrderUrl();
$order = getOrder($url);

handlePaymentRedirect($order);


$arResult['ORDER'] = $order;

$this->IncludeComponentTemplate();
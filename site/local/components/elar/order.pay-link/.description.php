<?php if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();
$arComponentDescription = array(
    'NAME' => 'order-pay-link',
    'DESCRIPTION' => 'order-pay-link',
    'SORT' => 20,
    'CACHE_PATH' => 'Y',
    "PATH" => array(
        "ID" => "content",
        "CHILD" =>
            array(
                "ID" => "order-pay-link",
                "NAME" => 'order-pay-link',
                "SORT" => 300,
            )
    )
);
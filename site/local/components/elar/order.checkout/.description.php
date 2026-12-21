<?php
if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();

$arComponentDescription = array(
    'NAME' => 'order-checkout',
    'DESCRIPTION' => 'order-checkout',
    'SORT' => 20,
    'CACHE_PATH' => 'Y',
    "PATH" => array(
        "ID" => "content",
        "CHILD" => array(
            "ID" => "order-checkout",
            "NAME" => 'order-checkout',
            "SORT" => 300,
        )
    )
);

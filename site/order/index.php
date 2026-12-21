<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/header.php");

$APPLICATION->SetTitle("Оформление заказа");

if ($_SERVER['REQUEST_URI'] == '/order/') {
    LocalRedirect('/checkout/');
    exit();
}

$isOneAuth = false;
global $USER;

$userEx = CUser::GetByID(
    $USER->GetID()
)->Fetch();

CModule::IncludeModule('sale');

$orderId = explode('-', $_GET['ORDER_ID'])[0];

$order = CSaleOrder::GetByID($orderId);

if($order['PAY_SYSTEM_ID'] == 1){

    $dbRes = \Bitrix\Sale\PropertyValueCollection::getList([
        'select' => ['*'],
        'filter' => [
            '=ORDER_ID' => $orderId, 
        ]
    ]);

    while ($item = $dbRes->fetch())
    {
        if($item['CODE'] == 'PAYMENT_LINK'){
            LocalRedirect('https://'.$item['VALUE']);
            exit();
        }
    }
}

if ($_GET['tkn'] == md5($_GET['userId'] . '89302778200')) {
    if ($_GET['userId']) {
        if (!$userEx) {
            $USER->Authorize($_GET['userId']);
            $isOneAuth = true;
        }
    }
}


?>

<?php if ($_GET['ORDER_ID']) { ?>
    <?php $APPLICATION->IncludeComponent('elar:order.download-invoice', '.default'); ?>
<?php } ?>

<?php $APPLICATION->IncludeComponent(

    "bitrix:sale.order.ajax",

    "v1",

    array(

        "ACTION_VARIABLE" => "soa-action",

        "ADDITIONAL_PICT_PROP_128" => "-",

        "ADDITIONAL_PICT_PROP_13" => "-",

        "ADDITIONAL_PICT_PROP_135" => "-",

        "ADDITIONAL_PICT_PROP_136" => "-",

        "ADDITIONAL_PICT_PROP_14" => "-",

        "ADDITIONAL_PICT_PROP_16" => "-",

        "ADDITIONAL_PICT_PROP_23" => "-",

        "ADDITIONAL_PICT_PROP_26" => "-",

        "ADDITIONAL_PICT_PROP_260" => "-",

        "ADDITIONAL_PICT_PROP_264" => "-",

        "ADDITIONAL_PICT_PROP_266" => "-",

        "ADDITIONAL_PICT_PROP_322" => "-",

        "ADDITIONAL_PICT_PROP_329" => "-",

        "ADDITIONAL_PICT_PROP_332" => "-",

        "ADDITIONAL_PICT_PROP_376" => "-",

        "ADDITIONAL_PICT_PROP_377" => "-",

        "ADDITIONAL_PICT_PROP_397" => "-",

        "ADDITIONAL_PICT_PROP_399" => "-",

        "ADDITIONAL_PICT_PROP_401" => "-",

        "ADDITIONAL_PICT_PROP_404" => "-",

        "ALLOW_APPEND_ORDER" => "Y",

        "ALLOW_AUTO_REGISTER" => "Y",

        "ALLOW_NEW_PROFILE" => "Y",

        "ALLOW_USER_PROFILES" => "Y",

        "BASKET_IMAGES_SCALING" => "adaptive",

        "BASKET_POSITION" => "before",

        "BRAND_PROPERTY" => "",

        "COMPATIBLE_MODE" => "Y",

        "COMPONENT_TEMPLATE" => "v1",

        "COMPOSITE_FRAME_MODE" => "A",

        "COMPOSITE_FRAME_TYPE" => "AUTO",

        "COUNT_DELIVERY_TAX" => "Y",

        "COUNT_DISCOUNT_4_ALL_QUANTITY" => "N",

        "DATA_LAYER_NAME" => "dataLayer",

        "DELIVERIES_PER_PAGE" => "4",

        "DELIVERY_FADE_EXTRA_SERVICES" => "N",

        "DELIVERY_NO_AJAX" => "Y",

        "DELIVERY_NO_SESSION" => "N",

        "DELIVERY_TO_PAYSYSTEM" => "d2p",

        "DISABLE_BASKET_REDIRECT" => "N",

        "DISPLAY_IMG_HEIGHT" => "90",

        "DISPLAY_IMG_WIDTH" => "90",

        "EMPTY_BASKET_HINT_PATH" => "/catalog",

        "HIDE_ORDER_DESCRIPTION" => "N",

        "MESS_ADDITIONAL_PROPS" => "Дополнительные свойства",

        "MESS_AUTH_BLOCK_NAME" => "Авторизация",

        "MESS_AUTH_REFERENCE_1" => "Символом \"звездочка\" (*) отмечены обязательные для заполнения поля.",

        "MESS_AUTH_REFERENCE_2" => "После регистрации вы получите информационное письмо.",

        "MESS_AUTH_REFERENCE_3" => "Личные сведения, полученные в распоряжение интернет-магазина при регистрации или каким-либо иным образом, не будут без разрешения пользователей передаваться третьим организациям и лицам за исключением ситуаций, когда этого требует закон или судебное решение.",

        "MESS_BACK" => "Назад",

        "MESS_BASKET_BLOCK_NAME" => "Товары в заказе",

        "MESS_BUYER_BLOCK_NAME" => "Покупатель",

        "MESS_COUPON" => "Купон",

        "MESS_DELIVERY_BLOCK_NAME" => "Способ доставки",

        "MESS_DELIVERY_CALC_ERROR_TEXT" => "Вы можете продолжить оформление заказа, а чуть позже менеджер магазина свяжется с вами и уточнит информацию по доставке.",

        "MESS_DELIVERY_CALC_ERROR_TITLE" => "Не удалось рассчитать стоимость доставки.",

        "MESS_ECONOMY" => "Экономия",

        "MESS_EDIT" => "изменить",

        "MESS_FAIL_PRELOAD_TEXT" => "Вы заказывали в нашем интернет-магазине, поэтому мы заполнили все данные автоматически. Обратите внимание на развернутый блок с информацией о заказе. Здесь вы можете внести необходимые изменения или оставить как есть и нажать кнопку \"#ORDER_BUTTON#\".",

        "MESS_FURTHER" => "Далее",

        "MESS_INNER_PS_BALANCE" => "На вашем пользовательском счете:",

        "MESS_MORE_DETAILS" => "Подробнее",

        "MESS_NAV_BACK" => "Назад",

        "MESS_NAV_FORWARD" => "Вперед",

        "MESS_NEAREST_PICKUP_LIST" => "Ближайшие пункты:",

        "MESS_ORDER" => "Оформить заказ",

        "MESS_ORDER_DESC" => "Комментарии к заказу:",

        "MESS_PAYMENT_BLOCK_NAME" => "Способ оплаты",

        "MESS_PAY_SYSTEM_PAYABLE_ERROR" => "Вы сможете оплатить заказ после того, как менеджер проверит наличие полного комплекта товаров на складе. Сразу после проверки вы получите письмо с инструкциями по оплате. Оплатить заказ можно будет в персональном разделе сайта.",

        "MESS_PERIOD" => "Срок доставки",

        "MESS_PERSON_TYPE" => "Тип плательщика",

        "MESS_PICKUP_LIST" => "Пункты самовывоза:",

        "MESS_PRICE" => "Стоимость",

        "MESS_PRICE_FREE" => "Бесплатно",

        "MESS_REGION_BLOCK_NAME" => "Тип покупателя и регион доставки",

        "MESS_REGION_REFERENCE" => "Выберите свой город в списке. Если вы не нашли свой город, выберите \"другое местоположение\", а город впишите в поле \"Город\"",

        "MESS_REGISTRATION_REFERENCE" => "Если вы впервые на сайте, и хотите, чтобы мы вас помнили и все ваши заказы сохранялись, заполните регистрационную форму.",

        "MESS_REG_BLOCK_NAME" => "Регистрация",

        "MESS_SELECT_PICKUP" => "Выбрать",

        "MESS_SELECT_PROFILE" => "Выберите профиль",

        "MESS_SUCCESS_PRELOAD_TEXT" => "Вы заказывали в нашем интернет-магазине, поэтому мы заполнили все данные автоматически. Если все заполнено верно, нажмите кнопку \"#ORDER_BUTTON#\".",

        "MESS_USE_COUPON" => "Применить купон",

        "ONLY_FULL_PAY_FROM_ACCOUNT" => "N",

        "PATH_TO_AUTH" => SITE_DIR . "auth/",

        "PATH_TO_BASKET" => SITE_DIR . "basket/",

        "PATH_TO_PAYMENT" => SITE_DIR . "order/payment/",

        "PATH_TO_PERSONAL" => SITE_DIR . "personal/",

        "PAY_FROM_ACCOUNT" => "N",

        "PAY_SYSTEMS_PER_PAGE" => "8",

        "PICKUPS_PER_PAGE" => "2",

        "PICKUP_MAP_TYPE" => "yandex",

        "PRODUCT_COLUMNS" => "",

        "PRODUCT_COLUMNS_HIDDEN" => array(

            0 => "PREVIEW_PICTURE",

            1 => "DETAIL_PICTURE",

            2 => "PREVIEW_TEXT",

            3 => "PROPS",

            4 => "NOTES",

            5 => "DISCOUNT_PRICE_PERCENT_FORMATED",

            6 => "PRICE_FORMATED",

            7 => "PROPERTY_PROP_2033",

        ),

        "PRODUCT_COLUMNS_VISIBLE" => array(

            0 => "PREVIEW_PICTURE",

            1 => "PROPS",

            2 => "NOTES",

            3 => "PRICE_FORMATED",

        ),

        "PROPS_FADE_LIST_1" => array(),

        "PROPS_FADE_LIST_10" => array(),

        "PROPS_FADE_LIST_12" => array(),

        "PROPS_FADE_LIST_13" => array(),

        "PROPS_FADE_LIST_2" => array(),

        "PROPS_FADE_LIST_7" => array(

            0 => "58",

            1 => "59",

            2 => "60",

            3 => "64",

        ),

        "PROPS_FADE_LIST_8" => array(

            0 => "65",

            1 => "67",

            2 => "69",

            3 => "70",

            4 => "71",

            5 => "76",

        ),

        "PROPS_FADE_LIST_9" => array(),

        "PROP_1" => "",

        "PROP_2" => "",

        "PROP_3" => "",

        "PROP_4" => "",

        "SEND_NEW_USER_NOTIFY" => "Y",

        "SERVICES_IMAGES_SCALING" => "standard",

        "SET_TITLE" => "Y",

        "SHOW_BASKET_HEADERS" => "Y",

        "SHOW_COUPONS" => "N",

        "SHOW_COUPONS_BASKET" => "Y",

        "SHOW_COUPONS_DELIVERY" => "N",

        "SHOW_COUPONS_PAY_SYSTEM" => "Y",

        "SHOW_DELIVERY_INFO_NAME" => "Y",

        "SHOW_DELIVERY_LIST_NAMES" => "Y",

        "SHOW_DELIVERY_PARENT_NAMES" => "Y",

        "SHOW_MAP_FOR_DELIVERIES" => array(

            0 => "2",

            1 => "46",

        ),

        "SHOW_MAP_IN_PROPS" => "Y",

        "SHOW_NEAREST_PICKUP" => "N",

        "SHOW_NOT_CALCULATED_DELIVERIES" => "Y",

        "SHOW_ORDER_BUTTON" => "final_step",

        "SHOW_PAYMENT_SERVICES_NAMES" => "Y",

        "SHOW_PAY_SYSTEM_INFO_NAME" => "Y",

        "SHOW_PAY_SYSTEM_LIST_NAMES" => "Y",

        "SHOW_PICKUP_MAP" => "Y",

        "SHOW_STORES_IMAGES" => "Y",

        "SHOW_TOTAL_ORDER_BUTTON" => "Y",

        "SHOW_VAT_PRICE" => "Y",

        "SKIP_USELESS_BLOCK" => "Y",

        "SPOT_LOCATION_BY_GEOIP" => "N",

        "TEMPLATE_LOCATION" => "popup",

        "TEMPLATE_THEME" => "blue",

        "USER_CONSENT" => "Y",

        "USER_CONSENT_ID" => "3",

        "USER_CONSENT_IS_CHECKED" => "Y",

        "USER_CONSENT_IS_LOADED" => "N",

        "USE_CUSTOM_ADDITIONAL_MESSAGES" => "Y",

        "USE_CUSTOM_ERROR_MESSAGES" => "Y",

        "USE_CUSTOM_MAIN_MESSAGES" => "Y",

        "USE_ENHANCED_ECOMMERCE" => "Y",

        "USE_PHONE_NORMALIZATION" => "Y",

        "USE_PRELOAD" => "Y",

        "USE_PREPAYMENT" => "N",

        "USE_YM_GOALS" => "Y",

        "YM_GOALS_COUNTER" => "91656206",

        "YM_GOALS_EDIT_BASKET" => "BX-basket-edit",

        "YM_GOALS_EDIT_DELIVERY" => "BX-delivery-edit",

        "YM_GOALS_EDIT_PAY_SYSTEM" => "BX-paySystem-edit",

        "YM_GOALS_EDIT_PICKUP" => "BX-pickUp-edit",

        "YM_GOALS_EDIT_PROPERTIES" => "BX-properties-edit",

        "YM_GOALS_EDIT_REGION" => "BX-region-edit",

        "YM_GOALS_INITIALIZE" => "BX-order-init",

        "YM_GOALS_MAX_BASKET" => "BX-basket-next",

        "YM_GOALS_MAX_DELIVERY" => "BX-delivery-next",

        "YM_GOALS_MAX_PAY_SYSTEM" => "BX-paySystem-next",

        "YM_GOALS_MAX_PICKUP" => "BX-pickUp-next",

        "YM_GOALS_MAX_PROPERTIES" => "BX-properties-next",

        "YM_GOALS_MAX_REGION" => "BX-region-next",

        "YM_GOALS_NEXT_BASKET" => "BX-basket-next",

        "YM_GOALS_NEXT_DELIVERY" => "BX-delivery-next",

        "YM_GOALS_NEXT_PAY_SYSTEM" => "BX-paySystem-next",

        "YM_GOALS_NEXT_PICKUP" => "BX-pickUp-next",

        "YM_GOALS_NEXT_PROPERTIES" => "BX-properties-next",

        "YM_GOALS_NEXT_REGION" => "N",

        "YM_GOALS_SAVE_ORDER" => "BX-order-save",

        "ADDITIONAL_PICT_PROP_414" => "-",

        "ADDITIONAL_PICT_PROP_415" => "-"

    ),

    false

); ?>

    <style>

        #bx-soa-order .bx-soa-cart-total-button-container {

            font-size: 11px;

            background-color: #ff6000;

            border-color: #ff6000;

        }

    </style>

    <style>

        .bx-blue .btn.btn-default {

            outline: 0;

            background-color: #ff6000;

            border-color: #ff6000;

            color: #FFF;

        }

    </style>

    <style>

        #bx-soa-order .bx-soa-pp-item-container .bx-soa-pp-company.bx-selected .bx-soa-pp-company-graf-container:after {

            content: "";

            position: absolute;

            left: 12px;

            top: 13px;

            width: 9px;

            height: 9px;

            background: #ff6000;

            border-radius: 100%;

            z-index: 2;

        }

    </style>

    <style>

        #bx-soa-order .bx-soa .form-group .radio-inline.checked label:after {

            content: "";

            position: absolute;

            left: 6px;

            top: 6px;

            width: 9px;

            height: 9px;

            background: #ff6000;

            border-radius: 100%;

        }

    </style>

    <style>

        #main .onoff input[type="checkbox"] + label:before {

            display: block;

            top: 4px;

            height: 18px;

            width: 33px;

            border-radius: 10px;

            background-color: #ff6000;

        }

    </style>

    <style>

        .bx-blue .btn.btn-default {

            outline: 0;

            background-color: #ff6000;

            border-color: #ff6000;

            color: #FFF;

        }

    </style>

    <style>

        .bx-blue .btn.btn-default:hover {

            outline: 0;

            background-color: #ff6000;

            border-color: #ff6000;

            color: #FFF;

        }

    </style>

    <style>

        .bx-blue .btn.btn-default {

            outline: 0;

            background-color: #ff6000;

            border-color: #ff6000;

            color: #FFF;

        }

    </style>

    <style>

        :root {

            --ui-field-size-lg: 47px;

            --ui-field-size-md: 39px;

            --ui-field-size-sm: 31px;

            --ui-field-size-xs: 26px;

            --ui-field-color-success: #7bd500;

            --ui-field-color-primary: #ff6000;

            --ui-field-color-secondary: #ff6000;

            --ui-field-color-danger: #ff5752;

            --ui-field-color-warning: #d5a933;

            --ui-field-color-disabled: #c6cdd3;

            --ui-field-size: var(--ui-field-size-md);

            --ui-field-border-radius: 2px;

            --ui-field-spacing: 12px;

        }

    </style>

    <style>

        :root {

            --ui-link-color: #ff6000;

            --ui-link-border-color: #ff6000;

        }

    </style>

<?php
if ($_GET['userId']) {
    if ($isOneAuth) {
        $USER->Logout();
    }
}
?>

<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/footer.php"); ?>
<? if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== TRUE) die();

use Bitrix\Main;
use Bitrix\Main\Localization\Loc;
use Bitrix\Main\Page\Asset;

\Bitrix\Main\UI\Extension::load("ui.fonts.ruble");

/**
 * @var array $arParams
 * @var array $arResult
 * @var string $templateFolder
 * @var string $templateName
 * @var CMain $APPLICATION
 * @var CBitrixBasketComponent $component
 * @var CBitrixComponentTemplate $this
 * @var array $giftParameters
 */

$documentRoot = Main\Application::getDocumentRoot();

$isCheckout = false;

$arUrl = explode('/', $_SERVER['REQUEST_URI']);

if ($arUrl[1] == 'checkout') {
    $isCheckout = true;
}


$separator = '/bitrix/templates';
$dir = explode($separator, __DIR__);
$dir = $separator . end($dir);

foreach (['css', 'js'] as $type) {

    foreach (glob(__DIR__ . '/source/' . $type . '/*.' . $type) as $path) {

        $path = explode($separator, $path);
        $path = $separator . end($path);

        if ($type == 'css') {
            Asset::getInstance()->addCss($path);
        } else {
            Asset::getInstance()->addJs($path);
        }
    }
}


if (empty($arParams['TEMPLATE_THEME'])) {
    $arParams['TEMPLATE_THEME'] = Main\ModuleManager::isModuleInstalled('bitrix.eshop') ? 'site' : 'blue';
}

if ($arParams['TEMPLATE_THEME'] === 'site') {
    $templateId = Main\Config\Option::get('main', 'wizard_template_id', 'eshop_bootstrap', $component->getSiteId());
    $templateId = preg_match('/^eshop_adapt/', $templateId) ? 'eshop_adapt' : $templateId;
    $arParams['TEMPLATE_THEME'] = Main\Config\Option::get('main', 'wizard_' . $templateId . '_theme_id', 'blue', $component->getSiteId());
}

if (!empty($arParams['TEMPLATE_THEME'])) {
    if (!is_file($documentRoot . '/bitrix/css/main/themes/' . $arParams['TEMPLATE_THEME'] . '/style.css')) {
        $arParams['TEMPLATE_THEME'] = 'blue';
    }
}

if (!isset($arParams['DISPLAY_MODE']) || !in_array($arParams['DISPLAY_MODE'], [
        'extended',
        'compact',
    ])) {
    $arParams['DISPLAY_MODE'] = 'extended';
}

$arParams['USE_DYNAMIC_SCROLL'] = isset($arParams['USE_DYNAMIC_SCROLL']) && $arParams['USE_DYNAMIC_SCROLL'] === 'N' ? 'N' : 'Y';
$arParams['SHOW_FILTER'] = isset($arParams['SHOW_FILTER']) && $arParams['SHOW_FILTER'] === 'N' ? 'N' : 'Y';

$arParams['PRICE_DISPLAY_MODE'] = isset($arParams['PRICE_DISPLAY_MODE']) && $arParams['PRICE_DISPLAY_MODE'] === 'N' ? 'N' : 'Y';

if (!isset($arParams['TOTAL_BLOCK_DISPLAY']) || !is_array($arParams['TOTAL_BLOCK_DISPLAY'])) {
    $arParams['TOTAL_BLOCK_DISPLAY'] = ['top'];
}

if (empty($arParams['PRODUCT_BLOCKS_ORDER'])) {
    $arParams['PRODUCT_BLOCKS_ORDER'] = 'props,sku,columns';
}

if (is_string($arParams['PRODUCT_BLOCKS_ORDER'])) {
    $arParams['PRODUCT_BLOCKS_ORDER'] = explode(',', $arParams['PRODUCT_BLOCKS_ORDER']);
}

$arParams['USE_PRICE_ANIMATION'] = isset($arParams['USE_PRICE_ANIMATION']) && $arParams['USE_PRICE_ANIMATION'] === 'N' ? 'N' : 'Y';
$arParams['EMPTY_BASKET_HINT_PATH'] = isset($arParams['EMPTY_BASKET_HINT_PATH']) ? (string)$arParams['EMPTY_BASKET_HINT_PATH'] : '/';
$arParams['USE_ENHANCED_ECOMMERCE'] = isset($arParams['USE_ENHANCED_ECOMMERCE']) && $arParams['USE_ENHANCED_ECOMMERCE'] === 'Y' ? 'Y' : 'N';
$arParams['DATA_LAYER_NAME'] = isset($arParams['DATA_LAYER_NAME']) ? trim($arParams['DATA_LAYER_NAME']) : 'dataLayer';
$arParams['BRAND_PROPERTY'] = isset($arParams['BRAND_PROPERTY']) ? trim($arParams['BRAND_PROPERTY']) : '';

if ($arParams['USE_GIFTS'] === 'Y') {
    $arParams['GIFTS_BLOCK_TITLE'] = isset($arParams['GIFTS_BLOCK_TITLE']) ? trim((string)$arParams['GIFTS_BLOCK_TITLE']) : Loc::getMessage('SBB_GIFTS_BLOCK_TITLE');

    CBitrixComponent::includeComponentClass('bitrix:sale.products.gift.basket');

    $giftParameters = [
        'SHOW_PRICE_COUNT' => 1,
        'PRODUCT_SUBSCRIPTION' => 'N',
        'PRODUCT_ID_VARIABLE' => 'id',
        'USE_PRODUCT_QUANTITY' => 'N',
        'ACTION_VARIABLE' => 'actionGift',
        'ADD_PROPERTIES_TO_BASKET' => 'Y',
        'PARTIAL_PRODUCT_PROPERTIES' => 'Y',

        'BASKET_URL' => $APPLICATION->GetCurPage(),
        'APPLIED_DISCOUNT_LIST' => $arResult['APPLIED_DISCOUNT_LIST'],
        'FULL_DISCOUNT_LIST' => $arResult['FULL_DISCOUNT_LIST'],

        'TEMPLATE_THEME' => $arParams['TEMPLATE_THEME'],
        'PRICE_VAT_INCLUDE' => $arParams['PRICE_VAT_SHOW_VALUE'],
        'CACHE_GROUPS' => $arParams['CACHE_GROUPS'],

        'BLOCK_TITLE' => $arParams['GIFTS_BLOCK_TITLE'],
        'HIDE_BLOCK_TITLE' => $arParams['GIFTS_HIDE_BLOCK_TITLE'],
        'TEXT_LABEL_GIFT' => $arParams['GIFTS_TEXT_LABEL_GIFT'],

        'DETAIL_URL' => isset($arParams['GIFTS_DETAIL_URL']) ? $arParams['GIFTS_DETAIL_URL'] : NULL,
        'PRODUCT_QUANTITY_VARIABLE' => $arParams['GIFTS_PRODUCT_QUANTITY_VARIABLE'],
        'PRODUCT_PROPS_VARIABLE' => $arParams['GIFTS_PRODUCT_PROPS_VARIABLE'],
        'SHOW_OLD_PRICE' => $arParams['GIFTS_SHOW_OLD_PRICE'],
        'SHOW_DISCOUNT_PERCENT' => $arParams['GIFTS_SHOW_DISCOUNT_PERCENT'],
        'DISCOUNT_PERCENT_POSITION' => $arParams['DISCOUNT_PERCENT_POSITION'],
        'MESS_BTN_BUY' => $arParams['GIFTS_MESS_BTN_BUY'],
        'MESS_BTN_DETAIL' => $arParams['GIFTS_MESS_BTN_DETAIL'],
        'CONVERT_CURRENCY' => $arParams['GIFTS_CONVERT_CURRENCY'],
        'HIDE_NOT_AVAILABLE' => $arParams['GIFTS_HIDE_NOT_AVAILABLE'],

        'PRODUCT_ROW_VARIANTS' => '',
        'PAGE_ELEMENT_COUNT' => 0,
        'DEFERRED_PRODUCT_ROW_VARIANTS' => \Bitrix\Main\Web\Json::encode(SaleProductsGiftBasketComponent::predictRowVariants($arParams['GIFTS_PAGE_ELEMENT_COUNT'], $arParams['GIFTS_PAGE_ELEMENT_COUNT'])),
        'DEFERRED_PAGE_ELEMENT_COUNT' => $arParams['GIFTS_PAGE_ELEMENT_COUNT'],

        'ADD_TO_BASKET_ACTION' => 'BUY',
        'PRODUCT_DISPLAY_MODE' => 'Y',
        'PRODUCT_BLOCKS_ORDER' => isset($arParams['GIFTS_PRODUCT_BLOCKS_ORDER']) ? $arParams['GIFTS_PRODUCT_BLOCKS_ORDER'] : '',
        'SHOW_SLIDER' => isset($arParams['GIFTS_SHOW_SLIDER']) ? $arParams['GIFTS_SHOW_SLIDER'] : '',
        'SLIDER_INTERVAL' => isset($arParams['GIFTS_SLIDER_INTERVAL']) ? $arParams['GIFTS_SLIDER_INTERVAL'] : '',
        'SLIDER_PROGRESS' => isset($arParams['GIFTS_SLIDER_PROGRESS']) ? $arParams['GIFTS_SLIDER_PROGRESS'] : '',
        'LABEL_PROP_POSITION' => $arParams['LABEL_PROP_POSITION'],

        'USE_ENHANCED_ECOMMERCE' => $arParams['USE_ENHANCED_ECOMMERCE'],
        'DATA_LAYER_NAME' => $arParams['DATA_LAYER_NAME'],
        'BRAND_PROPERTY' => $arParams['BRAND_PROPERTY'],
    ];
}

\CJSCore::Init([
    'fx',
    'popup',
    'ajax',
]);

$this->addExternalCss('/bitrix/css/main/bootstrap.css');
$this->addExternalCss($templateFolder . '/themes/' . $arParams['TEMPLATE_THEME'] . '/style.css');

$this->addExternalJs($templateFolder . '/js/mustache.js');
$this->addExternalJs($templateFolder . '/js/action-pool.js');
$this->addExternalJs($templateFolder . '/js/filter.js');
$this->addExternalJs($templateFolder . '/js/component.js');
$this->addExternalJs($templateFolder . '/js/basket.js');

$APPLICATION->AddViewContent('more_text_title', '<div class="basket-back font_xs"><a href="' . CMax::GetFrontParametrValue('CATALOG_PAGE_URL') . '" class="basket-back__link muted">' . Loc::getMessage('SBB_BACK_CATALOG_TITLE') . '</a></div>');

$mobileColumns = isset($arParams['COLUMNS_LIST_MOBILE']) ? $arParams['COLUMNS_LIST_MOBILE'] : $arParams['COLUMNS_LIST'];
$mobileColumns = array_fill_keys($mobileColumns, TRUE);

$jsTemplates = new Main\IO\Directory($documentRoot . $templateFolder . '/js-templates');
/** @var Main\IO\File $jsTemplate */
foreach ($jsTemplates->getChildren() as $jsTemplate) {
    if (strpos($jsTemplate->getPath(), '.back')) continue;
    include($jsTemplate->getPath());
}

$displayModeClass = $arParams['DISPLAY_MODE'] === 'compact' ? ' basket-items-list-wrapper-compact' : '';

if (empty($arResult['ERROR_MESSAGE'])) {
    if ($arParams['USE_GIFTS'] === 'Y' && $arParams['GIFTS_PLACE'] === 'TOP') {
        ?>
        <div data-entity="parent-container">
            <div class="catalog-block-header"
                 data-entity="header"
                 data-showed="false"
                 style="display: none; opacity: 0;">
                <?= $arParams['GIFTS_BLOCK_TITLE'] ?>
            </div>
            <?
            $APPLICATION->IncludeComponent('bitrix:sale.products.gift.basket', '.default', $giftParameters, $component);
            ?>
        </div>
        <?
    }

    if ($arResult['BASKET_ITEM_MAX_COUNT_EXCEEDED']) {
        ?>
        <div id="basket-item-message">
            <?= Loc::getMessage('SBB_BASKET_ITEM_MAX_COUNT_EXCEEDED', ['#PATH#' => $arParams['PATH_TO_BASKET']]) ?>
        </div>
        <?
    }

    ?>


    <div class="maxwidth-theme">
        <div id="basket-root" class="bx-basket bx-<?= $arParams['TEMPLATE_THEME'] ?> bx-step-opacity"
             style="opacity: 0;">


            <section class="cart">
                <div class="second__container  basket-items-list">
                    <a href="javascript:history.back()" class="cart__button__prev" style="display:block"><img
                                style="margin-right:5px" src="/images/arrowl.svg" alt="">Назад</a>
                    <div class="cart__container" id="basket-items-list-container">
                        <div class="cart__block">
                            <?php if (!$isCheckout) { ?>
                                <div class="cart__title__container">
                                    <h1 class="cart__title">Корзина</h1>
                                    <button class="cart__remove__all remove_all_basket delete_all"><img
                                                src="/images/basket.svg" alt="">Удалить всё
                                    </button>
                                </div>
                            <?php } else { ?>
                                <div class="cart__title__container">
                                    <h1 class="cart__title">Оформление заказа</h1>
                                    <button class="cart__remove__all remove_all_basket delete_all"><img
                                                src="/images/basket.svg" alt="">Удалить всё
                                    </button>
                                </div>
                            <?php } ?>
                            <hr class="main__line">
                            <?php if (!$isCheckout) { ?>
                                <div class="icons__menu">
                                    <button class="cart__remove__all  print-link"><img src="/images/print.svg" alt="">Распечатать
                                    </button>
                                    <button class="cart__remove__all" lass="animate-load" data-event="jqm"
                                            data-param-form_id="share_basket" data-name="share_basket"><img
                                                src="/images/share.svg" alt="">Поделиться
                                    </button>
                                </div>
                            <?php } ?>

                            <div class="<?php if ($isCheckout) { ?>checkoutBox<?php } ?>">
                                <?php if ($isCheckout) { ?>
                                    <div class="cart__title checkoutBox__title">Состав заказа</div>
                                <?php } ?>

                                <button class="cart__fast__add__product--button js__cart__fast__add__product--button active">
                                    <span>+</span> Добавить товар
                                </button>

                                <div class="cart__fast__add__product--wrapper cart__fast__add__product--active">
                                    <div class="cart__fast__add__product--search">
                                        <label>
                                            <span class="cart__fast__add__product--label">Найти товар</span>
                                            <input class="cart__fast__add__product--input js__cart__fast__add__product--input"
                                                   type="text"
                                                   name="fastAdd"
                                                   autocomplete="off"
                                                   value="">
                                            <span class="cart__fast__add__product__close js__cart__fast__add__product__close">&times;</span>
                                        </label>
                                        <div class="cart__fast__add__product--result js__cart__fast__add__product--result"></div>
                                    </div>
                                </div>


                                <div class="icons__menu second__menu">
                                    <input id="check__all" type="checkbox" class="custom-checkbox" data-cart='cart'>
                                    <label class="label_check" for="check__all">
                                        Выбрать всё
                                    </label>
                                    <button class="cart__remove__all"><img src="/images/basket.svg" alt="">Удалить
                                        выбранные
                                        <span class="count">(0)</span></button>
                                </div>
                                <div id="basket-items-list-wrapper">
                                    <div class="basket-items-list-container" id="basket-items-list-container">
                                        <div class="items__container basket-items-list-table" id="basket-item-list">
                                            <div class="basket-items-list" id="basket-item-table"></div>
                                        </div>
                                    </div>
                                </div>

                                <?php if ($isCheckout) { ?>
                                    <div class="checkoutBoxButton">Дальше</div>
                                <?php } ?>

                            </div>

                            <?php

                            if ($isCheckout) {
                                include $_SERVER['DOCUMENT_ROOT'] . '/checkout/checkout.php';
                            }

                            ?>


                        </div>
                        <div class="order__block basket-total-block" data-entity="basket-total-block">

                        </div>
                    </div>
                </div>
            </section>


        </div>
    </div>
    </div>
    <?
    if (!empty($arResult['CURRENCIES']) && Main\Loader::includeModule('currency')) {
        CJSCore::Init('currency');

        ?>
        <script>
            BX.Currency.setCurrencies(<?=CUtil::PhpToJSObject($arResult['CURRENCIES'], FALSE, TRUE, TRUE)?>);
        </script>
        <?
    }

    $signer = new \Bitrix\Main\Security\Sign\Signer;
    $signedTemplate = $signer->sign($templateName, 'sale.basket.basket');
    $signedParams = $signer->sign(base64_encode(serialize($arParams)), 'sale.basket.basket');
    $messages = Loc::loadLanguageFile(__FILE__);
    ?>


    <script>
        BX.message(<?=CUtil::PhpToJSObject($messages)?>);
        BX.Sale.BasketComponent.init({
            result: <?=CUtil::PhpToJSObject($arResult, FALSE, FALSE, TRUE)?>,
            params: <?=CUtil::PhpToJSObject($arParams)?>,
            template: '<?=CUtil::JSEscape($signedTemplate)?>',
            signedParamsString: '<?=CUtil::JSEscape($signedParams)?>',
            siteId: '<?=CUtil::JSEscape($component->getSiteId())?>',
            siteTemplateId: '<?=CUtil::JSEscape($component->getSiteTemplateId())?>',
            templateFolder: '<?=CUtil::JSEscape($templateFolder)?>'
        });
    </script>
    <? if ($arParams['DEFERRED_REFRESH'] !== "Y") {
        ?>
        <script>
            $(document).ready(function () {
                BX.Sale.BasketComponent.checkMinPrice();


            });
        </script>


        <?
    }
} else if ($arResult['EMPTY_BASKET']) {
    include(Main\Application::getDocumentRoot() . $templateFolder . '/empty.php');
} else {
    ShowError($arResult['ERROR_MESSAGE']);
}
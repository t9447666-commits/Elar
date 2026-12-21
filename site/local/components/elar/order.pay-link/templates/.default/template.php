<?php if (!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED !== true) die();

/** @var array $arParams */
/** @var array $arResult */

?>
<?php if ($arResult['ORDER']['PAYED'] == 'Y') { ?>
    <div class="orderPayLink">
        <div class="orderPayLink__title">
            Заказ оплачен!
        </div>
        <div class="orderPayLink__sub-title">
            Заказ № <?= $arResult['ORDER']['ID'] ?>
        </div>
        <div class="orderPayLink__text">
            Заказ успешно оплачен!
        </div>
    </div>
<?php } else { ?>
    <div class="orderPayLink">
        <div class="orderPayLink__title">
            Спасибо за заказ!
        </div>
        <div class="orderPayLink__sub-title">
            Заказ № <?= $arResult['ORDER']['ID'] ?>
        </div>
        <div class="orderPayLink__text">
            С Вами свяжется оператор и рассчитает стоимость доставки.
        </div>
    </div>
<?php } ?>
<? if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();

use Bitrix\Main\Localization\Loc;

/**
 * @var array $arParams
 */
function true_wordform($num, $form_for_1, $form_for_2, $form_for_5){
	$num = abs($num) % 100; // берем число по модулю и сбрасываем сотни (делим на 100, а остаток присваиваем переменной $num)
	$num_x = $num % 10; // сбрасываем десятки и записываем в новую переменную
	if ($num > 10 && $num < 20) // если число принадлежит отрезку [11;19]
		return $form_for_5;
	if ($num_x > 1 && $num_x < 5) // иначе если число оканчивается на 2,3,4
		return $form_for_2;
	if ($num_x == 1) // иначе если оканчивается на 1
		return $form_for_1;
	return $form_for_5;
}
if(!$arResult['TOTAL_RENDER_DATA']['DISABLE_CHECKOUT'])
$enable_checkout = true;
if($arResult['TOTAL_RENDER_DATA']['PRICE'] < 500)
$disabled = true;


?>
<script id="basket-total-template" type="text/html">

 <div class="order__block__container">
                        <div class="order__block__container__text">Вес заказа</div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text">{{{WEIGHT_FORMATED}}}</div>
                    </div>
                    <div class="order__block__container">
                        <div class="order__block__container__text">{{ITEMS_COUNT}} <?=true_wordform($arResult['TOTAL_RENDER_DATA']['ITEMS_COUNT'], 'товар', 'товара', 'товаров'); ?></div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text" data-entity="basket-total-price">{{{PRICE_FORMATED}}}</div>
                    </div>
                    <div class="order__block__container__itog">
                        <div class="order__block__container__itog__text">Итого:</div>
                        <div class="order__block__container__itog__text" data-entity="basket-total-price">{{{PRICE_FORMATED}}}</div>
                    </div>
                    <div class="order__block__container">
                        <div class="order__block__container__text orange">Экономия</div>
                        <div class="order__block__container__border"></div>
                        <div class="order__block__container__text orange">{{{DISCOUNT_PRICE_FORMATED}}}</div>
                    </div>
					<div class="required__bock {{#DISABLE_CHECKOUT}} show{{/DISABLE_CHECKOUT}}">
                        <div class="required__bock__right checkout-order">
                      
                        </div>
                    
                    </div>
                    <button  class="one__click {{#DISABLE_CHECKOUT}} disabled{{/DISABLE_CHECKOUT}}" <?if($enable_checkout):?>onclick="oneClickBuyBasket()"<?endif;?> >Заказать в 1 клик</button>
                    <button class="order__click {{#DISABLE_CHECKOUT}} disabled{{/DISABLE_CHECKOUT}}" {{#DISABLE_CHECKOUT}} disabled{{/DISABLE_CHECKOUT}}
							data-entity="basket-checkout-button">Перейти к оформлению</button>










</script>
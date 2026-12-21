<? if (!defined('B_PROLOG_INCLUDED') || B_PROLOG_INCLUDED !== true) die();

use Bitrix\Main\Localization\Loc;

/**
 * @var array $mobileColumns
 * @var array $arParams
 * @var string $templateFolder
 */

$usePriceInAdditionalColumn = in_array('PRICE', $arParams['COLUMNS_LIST']) && $arParams['PRICE_DISPLAY_MODE'] === 'Y';
$useSumColumn = in_array('SUM', $arParams['COLUMNS_LIST']);
$useActionColumn = in_array('DELETE', $arParams['COLUMNS_LIST']);

$restoreColSpan = 2 + $usePriceInAdditionalColumn + $useSumColumn + $useActionColumn;

$positionClassMap = array(
	'left' => 'basket-item-label-left',
	'center' => 'basket-item-label-center',
	'right' => 'basket-item-label-right',
	'bottom' => 'basket-item-label-bottom',
	'middle' => 'basket-item-label-middle',
	'top' => 'basket-item-label-top'
);

$discountPositionClass = '';
if ($arParams['SHOW_DISCOUNT_PERCENT'] === 'Y' && !empty($arParams['DISCOUNT_PERCENT_POSITION']))
{
	foreach (explode('-', $arParams['DISCOUNT_PERCENT_POSITION']) as $pos)
	{
		$discountPositionClass .= isset($positionClassMap[$pos]) ? ' '.$positionClassMap[$pos] : '';
	}
}

$labelPositionClass = '';
if (!empty($arParams['LABEL_PROP_POSITION']))
{
	foreach (explode('-', $arParams['LABEL_PROP_POSITION']) as $pos)
	{
		$labelPositionClass .= isset($positionClassMap[$pos]) ? ' '.$positionClassMap[$pos] : '';
	}
}

?>
<script id="basket-item-template" type="text/html">

<div class="item js-notice-block" id="basket-item-{{ID}}" data-entity="basket-item" data-id="{{ID}}" data-product_type="1">

		{{#SHOW_RESTORE}}
			
				<div class="basket-items-list-item-notification-inner basket-items-list-item-notification-removed" id="basket-item-height-aligner-{{ID}}">
					{{#SHOW_LOADING}}
						<div class="basket-items-list-item-overlay"></div>
					{{/SHOW_LOADING}}
					<div class="basket-items-list-item-removed-container">
						<div>
							<?=Loc::getMessage('SBB_GOOD_CAP')?> <strong>{{NAME}}</strong> <?=Loc::getMessage('SBB_BASKET_ITEM_DELETED')?>.
						</div>
						<div class="basket-items-list-item-removed-block">
							<a href="javascript:void(0)" data-entity="basket-item-restore-button">
								<?=Loc::getMessage('SBB_BASKET_ITEM_RESTORE')?>
							</a>
							<span class="basket-items-list-item-clear-btn" data-entity="basket-item-close-restore-button"></span>
						</div>
					</div>
				</div>
			
		{{/SHOW_RESTORE}}

{{^SHOW_RESTORE}}




	{{#SHOW_LOADING}}
						<div class="basket-items-list-item-overlay"></div>
					{{/SHOW_LOADING}}
                            <div class="item__check">
                                <input id="check_{{ID}}" type="checkbox" class="custom-checkbox item_checkbox" data-cart='cart'>
                                <label class="label_check" for="check_{{ID}}">
                                </label>
                            </div>

<div class="item__img js-notice-block__image" style="background:url({{{IMAGE_URL}}}{{^IMAGE_URL}}<?=$templateFolder?>/images/no_photo.png{{/IMAGE_URL}}) center center no-repeat; flex-shrink: 0; height:120px; width:120px; background-size: contain;">
<img src="{{{IMAGE_URL}}}{{^IMAGE_URL}}<?=$templateFolder?>/images/no_photo.png{{/IMAGE_URL}}" style="display:none;"/>
</div>
                          
                            <div class="item__info">
                                <div class="item__info__container">
                                    <div class="item__info__container__second">
                                        <div class="item__info__container-text">Артикул {{{ARTIKUL}}}</div>
                                 
                                    </div>
                                   
<div class="wish_item_button item-action">
 <span class="wish_item to rounded3  js-item-action" title="В избранном" data-title="В избранное" data-title_added="В избранном" data-quantity="1" data-action="favorite" data-item="{{PRODUCT_ID}}" data-iblock="128">

<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
<path d="M16.5 6.64666C16.5 7.80652 16.0546 8.92057 15.2593 9.74467C13.4287 11.6423 11.653 13.621 9.75397 15.4498C9.31867 15.8629 8.62815 15.8478 8.2116 15.416L2.74032 9.74467C1.08656 8.0304 1.08656 5.26292 2.74032 3.54868C4.41033 1.81759 7.13095 1.81759 8.80095 3.54868L8.99985 3.75482L9.1986 3.5488C9.9993 2.71838 11.0898 2.25 12.229 2.25C13.3681 2.25 14.4586 2.71833 15.2593 3.54868C16.0547 4.37284 16.5 5.48683 16.5 6.64666Z" stroke="currentColor" stroke-width="1.125" stroke-linejoin="round"/>
</svg>


</span>
</div>
                                </div>
                                <div class="item__name__container">
                                    <h2 class="item__name__container-name js-notice-block__title">{{NAME}}</h2>
                              {{#DISCOUNT_PRICE_PERCENT}}      <div class="sale">-{{DISCOUNT_PRICE_PERCENT_FORMATED}}</div>{{/DISCOUNT_PRICE_PERCENT}}
                                </div>
                                <div class="item__size__container">
                                    <div class="item__info__container-text size">
							{{{WEIGHT}}}</div>
                                    <div class="item__info__container-text size">{{{PRICE_FORMATED}}} за шт.</div>
                                </div>
                                <div class="add_container">
                                    <button class="cart__remove__all" data-entity="basket-item-delete"><img src="/images/basket.svg" alt="">Удалить</button>
                                    <div class="add__container__inner">
                                        <div class="quantity__container" data-entity="basket-item-quantity-block">
                                            <button type="text" class="quantity__container__operator" data-entity="basket-item-quantity-minus">-</button>
                                            <input type="text" value="{{QUANTITY}}" {{#NOT_AVAILABLE}} disabled="disabled"{{/NOT_AVAILABLE}} data-value="{{QUANTITY}}" data-entity="basket-item-quantity-field" id="basket-item-quantity-{{ID}}" class="quantity__container__counter">
                                            <button type="text" class="quantity__container__operator" data-entity="basket-item-quantity-plus">+</button>

{{#SHOW_LOADING}}
						<div class="basket-items-list-item-overlay"></div>
					{{/SHOW_LOADING}}








                                        </div>
                                        <div class="price__container">
                                            <div class="price__container__new">{{{SUM_PRICE_FORMATED}}}</div>
                                            <div class="price__container__old">{{{SUM_FULL_PRICE_FORMATED}}}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
{{/SHOW_RESTORE}}
                        </div>
{{^SHOW_RESTORE}}
	<div id="basket-services-item-{{ID}}">
		
		
		
		
	</div>
{{/SHOW_RESTORE}}
</script>
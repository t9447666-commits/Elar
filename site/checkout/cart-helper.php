<?php

CModule::IncludeModule("catalog");
CModule::IncludeModule("sale");

$products_in_cart = CSaleBasket::GetList(
    array(),
    [
        'FUSER_ID' => CSaleBasket::GetBasketUserID(),
        'LID' => SITE_ID,
        'ORDER_ID' => NULL
    ],
    false,
    false,
    array('ID', 'NAME', 'PRODUCT_ID', 'PRODUCT_PRICE_ID', 'PRICE', 'CURRENCY', 'QUANTITY', 'DETAIL_PAGE_URL')
);


?>

<?php foreach ($products_in_cart->arResult as $productCart) { 

	$product = CCatalogProduct::getById($productCart['PRODUCT_ID']);

?>
	<input type="hidden" class="quantity-<?=$productCart['ID']?>" value="<?=$product['QUANTITY']?>">
<? } ?>

<script type="text/javascript">
	$(function(){


		setInterval(function(){

			$('.item').each(function( index ) {
			  
				const id = $(this).data('id');
				const availableQuantity = Number($('.quantity-'+id).val());
				const count = Number($(this).find('.quantity__container__counter').val());

				if(count >= availableQuantity) {
					$(this).find('[data-entity="basket-item-quantity-plus"]').addClass('maxCount');
					$(this).find('.quantity__container__counter').css('pointer-events', 'none');

					if(!$(this).find('.maxCountLabel').length)
					{
						$(this).find('.quantity__container').append('<div class="maxCountLabel">Максимальное кол-во.</div>');
						$(this).find('.quantity__container__counter').val(availableQuantity + 1);
						$(this).find('[data-entity="basket-item-quantity-minus"]').click();
					}

				}

			});


		},100);
	

	});
</script>

<style>
	.maxCount {
		opacity: 0.4;
		pointer-events: none;
	}
	.quantity__container {
		position: relative;
	}
	.maxCountLabel {
	    position: absolute;
	    top: -37px;
	    background: #ff6f00;
	    padding: 2px 4px 2px 4px;
	    color: #fff;
	    font-size: 11px;
	    border-radius: 4px;
	    white-space: nowrap;
	}
	.item {
    margin-bottom: 56px;
	}
	/* mobile */

	@media screen and (max-width: 768px) {
		.maxCountLabel {
			top: 31px;
		}


		.item {
		    margin-bottom: 82px;
		}
	}

</style>


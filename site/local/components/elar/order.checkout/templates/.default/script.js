$(document).on('click', '.OrderCheckout__select', function () {
    $(this).toggleClass('OrderCheckout__select--open');
});

$(document).on('click', '.js_scrollTo', function () {

    setTimeout(() => {
        var el = $('#' + $(this).data('id'));

        if (el) {
            if (el.offset()) {
                $('html, body').animate({
                    scrollTop: el.offset().top - 100
                }, 400);
            }
        }
    }, 100);

})


$(function () {

    $('.quantity__container__counter').attr('maxlength', '3');



    $('[data-entity="basket-item-quantity-minus"]').html('<span>-</span>');

    setInterval(function () {
        if (!$('.js_createOrder').text().length) {
            $('.basket-total-block').append('<button type="button" class="order__click  js_createOrder js_createOrder--disabled">Оформить заказ</button>');
        }
    }, 400);

    $('.order__block__container__itog').before('<div class="orderSummaryDelivery"><span class="orderSummaryDelivery__title">Доставка</span> <span class="orderSummaryDelivery__value"></span></div>');
    $('.order__block__container__itog').after('<div class="orderSummaryInfo"></div>');

})

$(document).on('click', '.js_createOrder', function () {
    $('.js_createOrderWatcher').change();
    return false;
});

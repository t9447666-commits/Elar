$(function() {


    $('.js__cart__fast__add__product--button').on('click', function() {

        $(this).removeClass('active');
        $('.cart__fast__add__product--wrapper').addClass('active');
        $("body").find('.js__cart__fast__add__product--input').focus();
    });

    $('.js__cart__fast__add__product--input').on('keyup', function() {

        let request;
        let search = $(this).val();

        if(search.length >= 3) {

            setTimeout(function() {

                if(request) {
                    request.abort();
                }

                request = $.ajax({
                    url     : '/ajax/getListProductForFastAdd.php',
                    method  : 'post',
                    dataType: 'html',
                    data    : {
                        'search': search,
                    },
                    success : function(rData) {
                        $('.js__cart__fast__add__product--result').html(rData);
                    }
                });

            }, 1000);
        }
    });

    $(document.body).on('click', function(event) {

        if($('.cart__fast__add__product--wrapper').length &&
            !$(event.target).is('.js__cart__fast__add__product--button')) {

            if($('.cart__fast__add__product--wrapper.active').length) {

                if(!$(event.target).closest('.cart__fast__add__product--wrapper').length
                    && !$(event.target).is('.cart__fast__add__product--wrapper')) {

                    $('.js__cart__fast__add__product--button').addClass('active');
                    $('.cart__fast__add__product--wrapper').removeClass('active');
                    location.reload();
                }
            }
        }
    });

    $('.js__cart__fast__add__product__close').on('click', function() {

        $('.js__cart__fast__add__product--button').addClass('active');
        $('.cart__fast__add__product--wrapper').removeClass('active');
        location.reload();
    });

    $(document.body).on('click', '.js__cart__fast__add__product--item__button', function() {

        $(this).removeClass('active');
        $(this).parent().addClass('hide');

        // setTimeout(function() {
        //     location.reload();
        // }, 1000);

        // $(this).next().addClass('active');
    });

    function recalcItem(vThis) {

        let count  = parseInt(vThis.val());
        let itemId = vThis.closest('li').data('item');

        request = $.ajax({
            url     : '/bitrix/components/bitrix/sale.basket.basket/ajax.php',
            method  : 'post',
            dataType: 'html',
            data    : {
                ['basket[QUANTITY_' + itemId + ']']: count,
                'action'                           : 'recalculateAjax',
                'via_ajax'                         : 'Y',
                'site_id'                          : 33,
                'site_template_id'                 : 'aspro_max_copy',
            },
            success : function(rData) {

            }
        });
    }

    $(document.body).on('click', '.js_cart__fast__add__product--item__counter button', function() {

        let eInput   = $(this).siblings('input');
        let eCommand = $(this).text();
        let count    = parseInt(eInput.val());

        if(eCommand === '+') {
            count += 1;
        } else {
            count -= 1;
        }

        if(count < 0) count = 0;

        eInput.val(count);

        $(this).closest('.cart__fast__add__product--item__btns').find('.js__cart__fast__add__product--item__button').attr('data-quantity', count);

        // recalcItem(eInput);

        // eInput.target('change');
    });

    $(document.body).on('change keydown', '.js_cart__fast__add__product--item__counter input', function() {

        // recalcItem($(this));
    });

});
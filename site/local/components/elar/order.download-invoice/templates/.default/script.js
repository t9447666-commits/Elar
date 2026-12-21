$(function () {

    if ($('.orderDownloadInvoice').html().length > 2) {
        $('.sale_order_pay--box').before('<div class="orderDownloadInvoiceWrapper">' + $('.orderDownloadInvoice').html() + '</div>');
        $('.sale_order_pay--box').attr('id', 'sale_order_pay--box');
    }
});




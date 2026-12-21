<?php if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED !== TRUE) die();

/** @var array $arParams */
/** @var array $arResult */

if(!$arResult['orderDataId']) {
    return FALSE;
}

$this->addExternalJS('/local/components/elar/order.download-invoice/templates/.default/html2canvas.js');

?>

<div class="orderDownloadInvoice">
    <a href="#" download="Заказ <?=$arResult['orderDataId']?>.jpg" class="orderDownloadInvoice__button"
       style="opacity: 0.2; pointer-events: none;">
        <svg width="20" height="21" viewBox="0 0 20 21" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19.3617 12.4141C19.1924 12.4141 19.0301 12.4813 18.9104 12.601C18.7907 12.7207 18.7234 12.8831 18.7234 13.0524V18.1587C18.7234 18.746 18.2468 19.2226 17.6596 19.2226H2.34043C2.05842 19.2221 1.78809 19.1099 1.58868 18.9105C1.38927 18.7111 1.27705 18.4408 1.2766 18.1587V13.0524C1.2766 12.8831 1.20935 12.7207 1.08964 12.601C0.969939 12.4813 0.807585 12.4141 0.638298 12.4141C0.469011 12.4141 0.306657 12.4813 0.186953 12.601C0.067249 12.7207 2.52257e-09 12.8831 0 13.0524V18.1587C0 19.449 1.05021 20.4992 2.34043 20.4992H17.6596C18.9498 20.4992 20 19.449 20 18.1587V13.0524C20 12.8831 19.9328 12.7207 19.813 12.601C19.6933 12.4813 19.531 12.4141 19.3617 12.4141Z"
                  fill="#fff"/>
            <path d="M9.54655 15.2064C9.60588 15.2661 9.67642 15.3135 9.75412 15.3458C9.83183 15.3781 9.91516 15.3948 9.99932 15.3948C10.0835 15.3948 10.1668 15.3781 10.2445 15.3458C10.3222 15.3135 10.3928 15.2661 10.4521 15.2064L14.7074 10.9511C14.8138 10.8287 14.8699 10.6705 14.8642 10.5085C14.8585 10.3464 14.7915 10.1926 14.6767 10.078C14.5619 9.96343 14.4079 9.89671 14.2459 9.89132C14.0838 9.88593 13.9257 9.94226 13.8036 10.0489L10.6376 13.2149V1.1383C10.6376 0.969011 10.5704 0.806657 10.4507 0.686953C10.331 0.567249 10.1686 0.5 9.99932 0.5C9.83003 0.5 9.66768 0.567249 9.54797 0.686953C9.42827 0.806657 9.36102 0.969011 9.36102 1.1383V13.2149L6.19506 10.0489C6.07255 9.94483 5.91535 9.89064 5.75471 9.89715C5.59407 9.90366 5.44176 9.97039 5.32808 10.0841C5.21439 10.1978 5.14766 10.3501 5.14115 10.5107C5.13464 10.6713 5.18883 10.8286 5.29294 10.9511L9.54655 15.2064Z"
                  fill="#fff"/>
        </svg>
        <span>Скачать</span>
    </a>

</div>

<script>
    $(function() {

        $(window).on('load', function() {

            setTimeout(function() {

                $.ajax({
                    url     : '/local/components/elar/order.download-invoice/templates/.default/api/download.php',
                    method  : 'post',
                    dataType: 'json',
                    data    : {
                        image  : '',
                        orderId: '<?= $arResult['orderDataId']?>'
                    },
                    success : function(data) {

                        $('.orderDownloadInvoice__button').attr('href', data.url).css({
                            'opacity'       : 1,
                            'pointer-events': 'all'
                        });
                    }
                });

            }, 1000);

        });

        function downloadFile(url, fileName) {
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }


        $('.orderDownloadInvoice__button').on('click', function(e) {

            e.preventDefault();

            html2canvas(document.getElementById("sale_order_pay--box")).then(function(canvas) {

                $.ajax({
                    url     : '/local/components/elar/order.download-invoice/templates/.default/api/download.php',
                    method  : 'post',
                    dataType: 'json',
                    data    : {
                        image  : canvas.toDataURL("image/jpeg"),
                        orderId: '<?= $arResult['orderDataId']?>'
                    },
                    success : function(data) {

                        // $('.js_ticket--download').attr('src', data).removeClass('hide');
                        // $('#sale_order_pay--box').hide();

                        downloadFile(data.url, data.name);

                        // $('.orderDownloadInvoice__button').attr('href', data).css({
                        //     'opacity'       : 1,
                        //     'pointer-events': 'all'
                        // });
                    }
                });
            });
        });

    });
</script>

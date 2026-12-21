<a href="<?=SITE_DIR?>include/licenses_detail.php">Политика конфиденциальности</a>
<!-- Yandex.Market Widget -->
<script async src="https://aflt.market.yandex.ru/widget/script/api" type="text/javascript"></script>
<script type="text/javascript">
    (function (w) {
        function start() {
            w.removeEventListener("YaMarketAffiliateLoad", start);
            w.YaMarketAffiliate.createWidget({type:"models",
	containerId:"marketWidget",
	params:{clid:2331511,
		searchModelIds:[101859345760,
			101859345763,
			101859345764,
			101859353990 ],
		themeId:3 } });
        }
        w.YaMarketAffiliate
            ? start()
            : w.addEventListener("YaMarketAffiliateLoad", start);
    })(window);
</script>
<!-- End Yandex.Market Widget -->

<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>

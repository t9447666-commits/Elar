<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
/** @var array $arParams */
/** @var array $arResult */
/** @global CMain $APPLICATION */
/** @global CUser $USER */
/** @global CDatabase $DB */
/** @var CBitrixComponentTemplate $this */
/** @var string $templateName */
/** @var string $templateFile */
/** @var string $templateFolder */
/** @var string $componentPath */
/** @var CBitrixComponent $component */
$this->setFrameMode(true);
$items = $arResult['PROPERTIES']['ADV_ELAR_COMPANY']['VALUE'];
$totalItems = count($items);
?>

<div class="company-detail">
	<div class="maxwidth-theme logo-row main-title">
		<h1><?=$arResult['NAME']?></h1>
	</div>
	<div class="table-company">
		<div class="block_elar">
			<div class="maxwidth-theme logo-row flex-title">
				<div class="title-catalog">
					<div><?=$arResult['PROPERTIES']['TITLE_ELAR']['VALUE']?></div>
				</div> 
				<div class="border-title"></div>
			</div>
        </div>

		
		<div class="maxwidth-theme logo-row">
			<div class="elar-conent-adv">
				<div class="description-elar">
					<?=$arResult['PROPERTIES']['DESCRIPRION_ELAR']['VALUE']?>
				</div>
				<div class="advanted-elar">

					<div class="advanted-list" style="background-image:url('<?=CFile::GetPath($arResult['PROPERTIES']['PICTURE_ELAR_COMPANY']['VALUE']);?>');">
						<div class="advanted-elar-title">
								Наш ассортимент:
							</div>
						<div class="list-advanted">
							<?php for ($i = 0; $i < $totalItems; $i++): ?>
									<?php if ($i % 3 == 0): ?>
										<?php if ($i != 0):  ?>
											</ul>
										<?php endif; ?>
										<ul class="advanted-list-item">
									<?php endif; ?>
									
									<li class="advanted-item">
										<?= $items[$i] ?>
									</li>
									
								<?php endfor; ?>
							</ul> 
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div class="advanted-company-elar">
		<div class="maxwidth-theme logo-row flex-title">
			<div class="title-catalog">
				<div>	<?=$arResult['PROPERTIES']['TITLE_ADV']['VALUE']?></div>
			</div> 
			<div class="border-title"></div>
		</div>
		
		<div class="company-content">
			<div class="maxwidth-theme logo-row">
				<div class="text-company-description">
					<?=$arResult['PROPERTIES']['DESRIPTION_ADV']['VALUE']?>
				</div>
				<div class="company-flex">
					<div class="company-advanted">
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE']['VALUE']); ?>" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_COMPANY']['VALUE']?>
							</div>
						</div>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE_TWO']['VALUE']); ?>" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_COMPANY_TWO']['VALUE']?>
							</div>
						</div>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE_THREE']['VALUE']); ?>" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_COMPANY_THREE']['VALUE']?>
							</div>
						</div>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE_FOUR']['VALUE']); ?>" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_COMPANY_FOUR']['VALUE']?>
							</div>
						</div>
		
					</div>
					<div class="picutre-company" style="background-image:url('<?=$arResult["PREVIEW_PICTURE"]["SRC"]?>');">
		
					</div>
				</div>
			</div>
		</div>
	</div>	
	<div class="cenosti">
		<div class="maxwidth-theme logo-row flex-title">
			<div class="title-catalog">
				<div>	<?=$arResult['PROPERTIES']['TITLE_VALUES']['VALUE']?></div>
			</div> 
			<div class="border-title"></div>
		</div>

		<div class="sclad-content">
			<div class="maxwidth-theme logo-row">
				<div class="company-flex">
					<div class="company-advanted">
						<?if(!empty($arResult['PROPERTIES']['TEXT']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_TWO']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_TWO']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_THREE']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_THREE']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_FOUR']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_FOUR']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_FIVE']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
							<?=$arResult['PROPERTIES']['TEXT_FIVE']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_SIX']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_SIX']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_SEVEN']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_SEVEN']['VALUE']?>
							</div>
						</div>
						<?}?>
						<?if(!empty($arResult['PROPERTIES']['TEXT_EIGHT']['VALUE'])) {?>
						<div class="advanten-company-item">
							<div class="img-item-company">
								<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
							</div>
							<div class="text-item-company">
								<?=$arResult['PROPERTIES']['TEXT_EIGHT']['VALUE']?>
							</div>
						</div>
						<?}?>
					</div>
					<div class="picutre-company" style="background-image:url('<?=$arResult["DETAIL_PICTURE"]["SRC"]?>');">

					</div>
				</div>
			</div>
		</div>
	</div>
	<div class="sclad">
		<div class="maxwidth-theme logo-row flex-title">
				<div class="title-catalog">
					<div>	<?=$arResult['PROPERTIES']['TITLE_SCLAD']['VALUE']?></div>
				</div> 
				<div class="border-title"></div>
		</div>
		<div class="maxwidth-theme logo-row">
			<div class="cslad-content">
				<div class="img-sclad-container">
					<div class="img-sclad" style="background-image:url('<?=CFile::GetPath($arResult['PROPERTIES']['SCLAD_PICTURE']['VALUE']);?>');">
					</div>
					<div class="adres-sclad">
						<img src="/bitrix/templates/aspro_max_copy/components/bitrix/news.detail/ditail_company/img/adress.png" alt="">
						<?if(!empty($arResult['PROPERTIES']['SCLAD_ADRES']['~VALUE'])){?>
							<p><?=$arResult['PROPERTIES']['SCLAD_ADRES']['~VALUE']?></p>
						<?}?>
					</div>
				</div>
<div class="sclad-map-border">
				<div class="sclad-map">
					<div style="position:relative;overflow:hidden;"><a href="https://yandex.ru/maps/10174/saint-petersburg-and-leningrad-oblast/?utm_medium=mapframe&utm_source=maps" style="color:#eee;font-size:12px;position:absolute;top:0px;">Санкт‑Петербург и Ленинградская область</a><a href="https://yandex.ru/maps/10174/saint-petersburg-and-leningrad-oblast/house/beryozovaya_ulitsa_12/ZkAYfwVoS0ADQFtjfXRzcXtkYQ==/?ll=29.925654%2C59.815950&utm_medium=mapframe&utm_source=maps&z=13.69" style="color:#eee;font-size:12px;position:absolute;top:14px;">Берёзовая улица, 12 на карте Санкт‑Петербурга и Ленинградской области — Яндекс Карты</a><iframe src="https://yandex.ru/map-widget/v1/?ll=29.925654%2C59.815950&mode=whatshere&whatshere%5Bpoint%5D=29.928254%2C59.820775&whatshere%5Bzoom%5D=17&z=13.69" width="100%" height="450px" frameborder="0" allowfullscreen="true" style="position:relative;"></iframe></div>
				</div>
	</div>
			</div>
		</div>
	</div>
</div>

<style>
	.sclad-map-border{
		width: 100%;
		border-radius: 20px;
		background: rgb(242, 242, 242);
		padding: 22px;
}

	.sclad-map{
		max-width: 100%;
box-sizing: border-box;
border: 1.7px solid rgb(80, 80, 80);
border-radius: 20px;
		overflow: hidden;
}
</style>
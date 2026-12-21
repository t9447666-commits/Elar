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
?>

<div class="maxwidth-theme logo-row flex-title">
	<div class="title-catalog">
		<div><?=$arResult['NAME']?></div>
	</div> 
	<div class="border-title"></div>
</div>

<div class="sclad-content">
	<div class="maxwidth-theme logo-row">
		<div class="text-company-description">
			<?=$arResult['PREVIEW_TEXT']?>
		</div>
		<div class="company-flex">
			<div class="company-advanted">
				<p class="adv-sclad">Преимущества канбан-системы:</p>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY']['VALUE']?>
					</div>
				</div>
				<?}?>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY_TWO']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY_TWO']['VALUE']?>
					</div>
				</div>
				<?}?>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY_THREE']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY_THREE']['VALUE']?>
					</div>
				</div>
				<?}?>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY_FOUR']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY_FOUR']['VALUE']?>
					</div>
				</div>
				<?}?>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY_FIVE']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
					<?=$arResult['PROPERTIES']['TEXT_COMPANY_FIVE']['VALUE']?>
					</div>
				</div>
				<?}?>
				<?if(!empty($arResult['PROPERTIES']['TEXT_COMPANY_SIX']['VALUE'])) {?>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?=SITE_TEMPLATE_PATH?>/images/Vector 40 (1).svg" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY_SIX']['VALUE']?>
					</div>
				</div>
				<?}?>
			</div>
			<div class="picutre-company" style="background-image:url('<?=$arResult["PREVIEW_PICTURE"]["SRC"]?>');">

			</div>
		</div>
	</div>
</div>
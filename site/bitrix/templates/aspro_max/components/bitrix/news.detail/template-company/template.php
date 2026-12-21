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

<div class="company-content">
	<div class="maxwidth-theme logo-row">
		<div class="text-company-description">
			<?=$arResult['PREVIEW_TEXT']?>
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
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE_FIVE']['VALUE']); ?>" alt="">
					</div>
					<div class="text-item-company">
					<?=$arResult['PROPERTIES']['TEXT_COMPANY_FIVE']['VALUE']?>
					</div>
				</div>
				<div class="advanten-company-item">
					<div class="img-item-company">
						<img src="<?= CFile::GetPath($arResult['PROPERTIES']['COMPANY_PICTURE_SIX']['VALUE']); ?>" alt="">
					</div>
					<div class="text-item-company">
						<?=$arResult['PROPERTIES']['TEXT_COMPANY_SIX']['VALUE']?>
					</div>
				</div>
			</div>
			<div class="picutre-company" style="background-image:url('<?=$arResult["PREVIEW_PICTURE"]["SRC"]?>');">

			</div>
		</div>
	</div>
</div>
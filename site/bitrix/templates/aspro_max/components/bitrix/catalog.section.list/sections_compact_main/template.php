<? if (!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED !== true)
	die(); ?>
<? $this->setFrameMode(true); ?>
<? use \Bitrix\Main\Localization\Loc; ?>
<? if ($arResult["SECTIONS"]) { ?>
	<? global $arTheme;
	$bSlick = ($arParams['NO_MARGIN'] == 'Y');
	$bIcons = ($arParams['SHOW_ICONS'] == 'Y'); ?>
	<div class="maxwidth-theme logo-row flex-title">
		<div class="title-catalog">
			<div>Каталог</div>
			<a class="catalog__link__watch__all" href="https://elar.group/catalog/">Смотреть всё</a>
		</div>
		<div class="border-title"></div>
	</div>
	<div class="section-compact-list catalog-elar">
		<div class="row<?= ($bSlick ? ' margin0' : ''); ?> flexbox">

			<? $cnt = 0; ?>
			<? foreach ($arResult["SECTIONS"] as $arItems) {
				$this->AddEditAction($arItems['ID'], $arItems['EDIT_LINK'], CIBlock::GetArrayByID($arItems["IBLOCK_ID"], "SECTION_EDIT"));
				$this->AddDeleteAction($arItems['ID'], $arItems['DELETE_LINK'], CIBlock::GetArrayByID($arItems["IBLOCK_ID"], "SECTION_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_SECTION_DELETE_CONFIRM')));
				?>
				<? if ($cnt < 7): ?>
					<?
					$names = explode(" ", $arItems["NAME"]);
					?>
					<div class="col-lg-3 col-md-4 col-xs-6 col-xxs-12 color-padding">
						<div class="section-compact-list__item item flexbox flexbox--row"
							id="<?= $this->GetEditAreaId($arItems['ID']); ?>">
							<?/*if($arParams["SHOW_SECTION_LIST_PICTURES"]=="Y"):?>
												<div class="section-compact-list__image<?=($bIcons && $arItems["UF_CATALOG_ICON"] ? ' with-icons colored_theme_svg' : '');?> flexbox flexbox--row">
													<?\Aspro\Functions\CAsproMaxItem::showSectionImg($arParams, $arItems, $bIcons);?>
												</div>
											<?endif;*/ ?>

							<div class="section-compact-list__info" style="background:<?= $arItems['UF_COLOR'] ?>;">
								<? foreach ($names as $name): ?>
									<a href="<?= $arItems["SECTION_PAGE_URL"] ?>" style="background:<?= $arItems['UF_COLOR'] ?>;"
										class="section-compact-list__link dark_link option-font-bold">

										<span class="name_catalog"><?= $name ?></span>

									</a>
								<? endforeach; ?>
								<? if ($arItems["ELEMENT_CNT"]): ?>
									<span class="element-count2 muted font_upper"
										style="background:<?= $arItems['UF_COLOR'] ?>;"><?= \Aspro\Functions\CAsproMax::declOfNum($arItems["ELEMENT_CNT"], array(Loc::getMessage('COUNT_ELEMENTS_TITLE'), Loc::getMessage('COUNT_ELEMENTS_TITLE_2'), Loc::getMessage('COUNT_ELEMENTS_TITLE_3'))) ?></span>
								<? endif; ?>
							</div>
							<div class="item-picture-catalog" style="background-image:url('<?= $arItems['PICTURE']['SRC'] ?>'); ">
							</div>

						</div>
					</div>
				<? else: ?>
					<?
					$names = explode(" ", $arItems["NAME"]);
					?>
					<div class="col-lg-3 col-md-4 col-xs-6 col-xxs-12 color-padding unactive__catalog__item">
						<div class="section-compact-list__item item flexbox flexbox--row"
							id="<?= $this->GetEditAreaId($arItems['ID']); ?>">
							<?/*if($arParams["SHOW_SECTION_LIST_PICTURES"]=="Y"):?>
												<div class="section-compact-list__image<?=($bIcons && $arItems["UF_CATALOG_ICON"] ? ' with-icons colored_theme_svg' : '');?> flexbox flexbox--row">
													<?\Aspro\Functions\CAsproMaxItem::showSectionImg($arParams, $arItems, $bIcons);?>
												</div>
											<?endif;*/ ?>

							<div class="section-compact-list__info" style="background:<?= $arItems['UF_COLOR'] ?>;">
								<? foreach ($names as $name): ?>
									<a href="<?= $arItems["SECTION_PAGE_URL"] ?>" style="background:<?= $arItems['UF_COLOR'] ?>;"
										class="section-compact-list__link dark_link option-font-bold">

										<span class="name_catalog"><?= $name ?></span>

									</a>
								<? endforeach; ?>
								<? if ($arItems["ELEMENT_CNT"]): ?>
									<span class="element-count2 muted font_upper"
										style="background:<?= $arItems['UF_COLOR'] ?>;"><?= \Aspro\Functions\CAsproMax::declOfNum($arItems["ELEMENT_CNT"], array(Loc::getMessage('COUNT_ELEMENTS_TITLE'), Loc::getMessage('COUNT_ELEMENTS_TITLE_2'), Loc::getMessage('COUNT_ELEMENTS_TITLE_3'))) ?></span>
								<? endif; ?>
							</div>
							<div class="item-picture-catalog" style="background-image:url('<?= $arItems['PICTURE']['SRC'] ?>'); ">
							</div>

						</div>
					</div>
				<? endif; ?>
				<? $cnt++; ?>
			<? } ?>
		</div>
		<button class="catalog__button__orange">Смотреть всё</button>

	</div>
	<!-- catalog__from moved to index.php after Hurry to Buy block -->
<? } ?>
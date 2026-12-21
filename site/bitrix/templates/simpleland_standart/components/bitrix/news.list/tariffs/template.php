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


<section id="prices" class="prices text-center masked section" data-stellar-background-ratio="0.7">
        <div class="container rel-1">
          <div class="row">
            <div class="text-center text-white col-md-6 col-md-offset-3">
              <h2 class="text-white section-title"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/price-name.php"), false);?></h2>
              <p class="text-opacity"><?$APPLICATION->IncludeComponent("bitrix:main.include","",array("AREA_FILE_SHOW" => "file", "PATH" => SITE_TEMPLATE_PATH."/includes/price-text.php"), false);?></p>
            </div>
          </div>
          <div class="section-body">
            <div class="row-price">
            <?  $i = 1;
                foreach($arResult["ITEMS"] as $arItem):
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));                              
                    if ($i == 1) $class = 'wow fadeInLeft';
                    if ($i == 2) $class = 'leading'; 
                    if ($i == 3) $class = 'wow fadeInRight';   
            ?>
              <div class="col-price <?=$class;?>" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                <div class="price-box">
                  <div class="price-body">
                    <div class="price-inner">
                      <header class="price-header">
                        <h4 class="price-title"><?=$arItem['NAME'];?></h4>
                        <div class="price">
                          <strong class="price-amount"><?=$arItem["PROPERTIES"]['PRICE']['VALUE'];?></strong>
                          <strong class="price-period"><?=$arItem["PROPERTIES"]['CUR_PERIOD']['VALUE'];?></strong>
                        </div>
                      </header>
                      <div class="price-features">
                        <ul>
                        <? foreach ($arItem['PROPERTIES']['OSOB']['VALUE'] as $TarifOsob) { ?>
                          <li><?=$TarifOsob;?></li>
                        <? } ?>
                        </ul>
                      </div>
                      <a href="#orderform" class="btn"><?=$arItem["PROPERTIES"]['BUTTON']['VALUE'];?></a>
                    </div>
                  </div>
                </div>
              </div>
              <?
                $i++;
                endforeach;
              ?>
            </div>
          </div>
        </div>
      </section>

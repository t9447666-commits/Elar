<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>
<?
$image_src =  CFile::GetPath($arResult['SECTION']['PATH'][0]["DETAIL_PICTURE"]);
?>
<section id="features2" class="features section">
        <div class="container">
          <div class="row-padding row-columns row">
            <div class="col-feature-img text-center column column-padding col-md-5 col-md-push-7 wow fadeInUp">
              <img class="feature-img" src="<?=$image_src;?>" alt="<?=$arResult['SECTION']['PATH'][0]['NAME'];?>" title="<?=$arResult['SECTION']['PATH'][0]['NAME'];?>" />
            </div>
            <div class="col-feature column column-padding col-md-7 col-md-pull-5">
              <h2 class="section-title"><?=$arResult['SECTION']['PATH'][0]['NAME'];?></h2>
              <div class="row">
                <div class="col-md-10">
                  <p><?=$arResult['SECTION']['PATH'][0]['DESCRIPTION'];?></p>
                </div>
              </div>
              <div class="section-body">
                <div class="row row-columns">
                <?foreach($arResult["ITEMS"] as $arItem):
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));
                ?>
                  <div class="column col-md-6" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                    <div class="media-left">
                      <span class="fa-stack fa-lg">
                        <i class="fa fa-circle fa-stack-2x"></i>
                        <i class="fa <?=$arItem['CODE'];?> text-white fa-stack-1x fa-inverse"></i>
                      </span>
                    </div>
                    <div class="media-right">
                      <h4><?=$arItem['NAME'];?></h4>
                      <p><?=$arItem['PREVIEW_TEXT'];?></p>
                    </div>
                  </div>
                <? endforeach;?>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
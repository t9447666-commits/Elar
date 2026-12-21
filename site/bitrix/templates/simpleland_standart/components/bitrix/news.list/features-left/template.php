<?if(!defined("B_PROLOG_INCLUDED") || B_PROLOG_INCLUDED!==true)die();
$this->setFrameMode(true);
?>
<?
$image_src =  CFile::GetPath($arResult['SECTION']['PATH'][0]["DETAIL_PICTURE"]);
?>

<section id="features1" class="features bgc-light section">
        <div class="container">
          <div class="row-columns row-padding row">  
            <div class="col-feature-img column column-padding col-md-5 text-center wow fadeInLeft">
              <img class="feature-img" src="<?=$image_src;?>" alt="<?=$arResult['SECTION']['PATH'][0]['NAME'];?>" title="<?=$arResult['SECTION']['PATH'][0]['NAME'];?>" />
            </div>
            <div class="col-feature column column-padding col-md-6">
              <h2 class="section-title"><?=$arResult['SECTION']['PATH'][0]['NAME'];?></h2>
              <p><?=$arResult['SECTION']['PATH'][0]['DESCRIPTION'];?></p>
              <div class="section-body">
              <?foreach($arResult["ITEMS"] as $arItem):
                    $this->AddEditAction($arItem['ID'], $arItem['EDIT_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_EDIT"));
           	        $this->AddDeleteAction($arItem['ID'], $arItem['DELETE_LINK'], CIBlock::GetArrayByID($arItem["IBLOCK_ID"], "ELEMENT_DELETE"), array("CONFIRM" => GetMessage('CT_BNL_ELEMENT_DELETE_CONFIRM')));              
              ?>
                <div class="column" id="<?=$this->GetEditAreaId($arItem['ID']);?>">
                  <div class="media-left">
                    <i class="fa fa-2x <?=$arItem['CODE'];?>"></i>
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
      </section>
      
<? //pr ($arResult['SECTION']); ?>      

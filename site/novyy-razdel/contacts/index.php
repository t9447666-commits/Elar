<?
require($_SERVER["DOCUMENT_ROOT"]."/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetTitle("Контакты");
?>

 <section class="contact">
        <div class="second__container">
            <?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/title__contacts.php"
	)
);?> 
            <?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/subtitle__contacts.php"
	)
);?>
            <hr class="main__line">
            <div class="contact__container">
                <div class="contact__container__info">
                    <div class="contact__container__block">
						<img src="<?=SITE_TEMPLATE_PATH;?>/images/mail.svg" alt="" class="contact__photo">
                        <?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/email__contacts.php"
	)
);?> 

                    </div>
                    <div class="contact__container__block">
						<img src="<?=SITE_TEMPLATE_PATH;?>/images/CarsIcon.svg" alt="" class="contact__photo">
                        <?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/phone__contacts.php"
	)
);?> 
                    </div>
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/Time.svg" alt="" class="contact__photo">
                       <?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/timeJob__contacts.php"
	)
);?> 
                    </div>
                    <div class="contact__container__block">
                        <img src="<?=SITE_TEMPLATE_PATH;?>/images/CooperationIcon.svg" alt="" class="contact__photo">
<?$APPLICATION->IncludeComponent(
	"bitrix:main.include",
	"",
	Array(
		"AREA_FILE_SHOW" => "file",
		"AREA_FILE_SUFFIX" => "inc",
		"EDIT_TEMPLATE" => "",
		"PATH" => SITE_TEMPLATE_PATH."/includes/adress__contact.php"
	)
);?> 
                    </div>
                </div>
                <div class="contact-map">

					<div style="position:relative;overflow:hidden;"><a href="https://yandex.ru/maps/10174/saint-petersburg-and-leningrad-oblast/?utm_medium=mapframe&utm_source=maps" style="color:#eee;font-size:12px;position:absolute;top:0px;">Санкт‑Петербург и Ленинградская область</a><a href="https://yandex.ru/maps/10174/saint-petersburg-and-leningrad-oblast/house/beryozovaya_ulitsa_12/ZkAYfwVoS0ADQFtjfXRzcXtkYQ==/?ll=29.925654%2C59.815950&utm_medium=mapframe&utm_source=maps&z=13.69" style="color:#eee;font-size:12px;position:absolute;top:14px;">Берёзовая улица, 12 на карте Санкт‑Петербурга и Ленинградской области — Яндекс Карты</a><iframe src="https://yandex.ru/map-widget/v1/?ll=29.925654%2C59.815950&mode=whatshere&whatshere%5Bpoint%5D=29.928254%2C59.820775&whatshere%5Bzoom%5D=17&z=13.69" width="100%" height="450px" frameborder="0" allowfullscreen="true" style="position:relative;"></iframe></div>
				
				</div>
            </div>
        </div>
    </section>

<style>
.contact__text-name,.contact__text-adress{
	font-size: 20px;
    font-weight: 600;
    line-height: 120%;
}
.second__container{
    max-width: 1160px;
    width: 100%;
    margin: 0 auto;
}
	.contact-map iframe{
		height: 476px;
}
.main__sub{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 600;
    line-height: 27px;
    letter-spacing: 2%;
    text-align: left;
    margin-top: 43px;
}

.contact__container__block img{
		margin-left: 0;
}
	.contact{
		margin-top: 30px
}
.main__title{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 32px;
    font-weight: 700;
    line-height: 44px;
    letter-spacing: 2%;
    text-align: left;
    margin-bottom: 20px;
}

.main__line{
    width:100%;
    height: 1px;
    background: rgb(254, 111, 0);
    color: rgb(254, 111, 0);
    border: none;
}

.orange__button{
    color: rgb(255, 255, 255);
    font-family: "Open Sans";
    font-size: 18px;
    font-weight: 600;
    line-height: 25px;
    letter-spacing: 2%;
    text-align: left;
    border-radius: 30px;
    background: rgb(254, 111, 0);
    max-width: 220px;
    height: 60px;
    width: 100%;
    line-height: 55px;
    border: none;
    text-align: center;
}
.title{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 49px;
    font-weight: 700;
    line-height: 67px;
    letter-spacing: 2%;
    text-align: left;
    margin-bottom: 39px;
}

.main__title-midle{
    font-weight: 500;
    font-size: 30px;
    line-height: 41px;
}

.contact__container__info{
    display: flex;
    flex-direction: column;
    grid-gap: 10px;
    width: 100%;
}

.contact__container{
    display: flex;
    grid-gap: 20px;
    margin-top: 48px;
    justify-content: space-between;
}

.contact-map{
    max-width: 570px;
    width: 100%;
    height: 476px;
    box-sizing: border-box;
    border: 1.5px solid rgb(80, 80, 80);
    border-radius: 20px;
    overflow: hidden;
}

.contact-map div{
    border-radius: 30px;
	height: 100%;
	border-radius: 20px;
}
.top-block-wrapper{
		display:none;
}
.contact__container__block{
    border-radius: 20px;
    background: rgb(249, 249, 249);
    max-width: 570px;
    width: 100%;
    display: flex;
    align-items: center;
    padding: 27px 0;
    padding-left: 20px;

}

.contact__text a{
	color: rgb(0,0,0);
	text-decoration: underline;
}

.contact__text{
    color: rgb(0, 0, 0);
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 600;
    line-height: 120%;
	margin: 0;
    letter-spacing: 2%;
    text-align: left;
    max-width: 428px;
    width: 100%;
}

.contact__text-small{
    color: rgb(0, 0, 0);
    display: inline;
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 300;
    line-height: 120%;
    letter-spacing: 2%;
    text-align: left;
    margin-left: 3px;
}

.contact__text-middle{
    color: rgb(0, 0, 0);
    display: inline;
    font-family: "Open Sans";
    font-size: 20px;
    font-weight: 400;
    line-height: 120%;
    letter-spacing: 2%;
    text-align: left;
    margin-left: 3px;
}

.contact__photo{
    margin-right: 28px;
}

.contact__text-underline{
    text-decoration: underline;
}

.contact__text-weight{
    font-weight: 500;
}
.contact-map iframe{
	height: 100%;
	border-radius: 20px;
}
@media(max-width: 1085px){
    .contact__container__block{
        padding-right: 20px;
    }
}

@media(max-width: 1024px){
    .contact__container{
        flex-direction: column;
    }
    .contact__container__block{
        max-width: 100%;
    }
    .contact-map{
        max-width: 100%;
        height: 476px;
    }
}

@media(max-width: 768px){
    .title{
        font-size: 36px;
        line-height: 49px;
        margin-bottom: 25px;
    }
	.contact__text a{
		text-decoration: none;
	}
    .main__title-midle {
        font-size: 20px;
        font-weight: 600;
        line-height: 27px;
    }
    .contact__container{
        margin-top: 25px;
    }
    .contact__text{
        font-size: 18px;
    }
    .contact__text-underline{
        text-decoration: none;
    }
    .contact__photo{
        width: 30px;
        height: 30px;
    }
    .contact-map{
        height: 421px;
    }
    .contact__text-data{
        text-decoration: none;
    }
}

@media(max-width: 680px){
    .contact-map{
        height: 381px;
    }

}


@media(max-width: 560px){
    .contact-map{
        height: 301px;
    }
}

@media(max-width: 480px){
	.contact__text a{
		text-decoration: underline;
	}
    .title{
        font-size: 24px;
        font-weight: 700;
        line-height: 33px;
        margin-bottom: 15px;
    }
    .main__title {
        font-size: 14px;
        font-weight: 600;
        line-height: 19px;
    }
    .contact__photo{
        width: 25px;
        height: 25px;
		margin-right: 18px;
    }
    .contact__text{
        font-size: 14px;
        font-weight: 700;
    }
    .contact__text-small{
        font-size: 14px;
        text-decoration: underline;
    }
    .contact__text-middle{
        font-size: 14px;
        font-weight: 400;
    }
    .contact__text-data{
        text-decoration: none;
        font-size: 14px;
        font-weight: 400;
    }
    .contact__text-name{
        font-size: 14px;
        font-weight: 700;
        line-height: 19px;
		display: block;
        margin-bottom: -10px;
    }
    .contact__text-adress{
        font-size: 14px;
        font-weight: 700;
        padding-bottom: 3px;
		line-height: 30px;
    }
    .contact-map{
        height: 260px;
    }
    .contact__container__block{
        padding: 15px 28px;
    }
}

@media(max-width: 330px){
    .title{
        margin-bottom: 10px;
    }

    .contact__photo{
        margin-right: 7px;
    }

    .contact__text{
        font-size: 14px;
        font-weight: 600;
        line-height: 19px;
    }
    .contact__text-underline{
        text-decoration: underline;
    }
    .contact__text-middle{
        font-weight: 300;
    }
    .contact__text-name{
        font-size: 14px;
        font-weight: 600;
        line-height: 18px;
        height:32px;
        display: block;
    }
    .contact__text-data{
        font-size: 14px;
        font-weight: 300;
        line-height: 120%;
    }
    .contact__photo{
        width: 23px;
        height: 23px;
		margin-right: 21px;
    }
    .contact__text-adress{
        font-size: 14px;
        font-weight: 600;
        line-height: 30px;

    }
    .contact-map{
        height: 260px;
    }
	.contact__container__block{
		padding 15px 19px!important;
	}
}
</style>

<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>
<?require($_SERVER["DOCUMENT_ROOT"]."/bitrix/footer.php");?>
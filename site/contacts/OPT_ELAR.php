<?

require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/header.php");
$APPLICATION->SetPageProperty("HIDE_LEFT_BLOCK", "Y");
$APPLICATION->SetPageProperty("HIDETITLE", "Y");
$APPLICATION->SetTitle("Заказ оптом");
?>
    <section class="wholesale">
        <div class="wholesale__container">
            <div class="wholesale__bg">
                <div class="second__container second__container-width">
                    <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                        "AREA_FILE_SHOW"   => "file",
                        "AREA_FILE_SUFFIX" => "inc",
                        "EDIT_TEMPLATE"    => "",
                        "PATH"             => SITE_TEMPLATE_PATH . "/includes/title__wholesale.php",
                    ]); ?>
                    <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                        "AREA_FILE_SHOW"   => "file",
                        "AREA_FILE_SUFFIX" => "inc",
                        "EDIT_TEMPLATE"    => "",
                        "PATH"             => SITE_TEMPLATE_PATH . "/includes/subtitle__wholesale.php",
                    ]); ?>
                    <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                        "AREA_FILE_SHOW"   => "file",
                        "AREA_FILE_SUFFIX" => "inc",
                        "EDIT_TEMPLATE"    => "",
                        "PATH"             => SITE_TEMPLATE_PATH . "/includes/buttonTop__wholesale.php",
                    ]); ?>
                </div>
            </div>
        </div>
    </section>
    <section class="form">
        <div class="form__container">
            <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                "AREA_FILE_SHOW"   => "file",
                "AREA_FILE_SUFFIX" => "inc",
                "EDIT_TEMPLATE"    => "",
                "PATH"             => SITE_TEMPLATE_PATH . "/includes/title__form.php",
            ]); ?>

            <hr class="main__line">
            <? $APPLICATION->IncludeComponent("bitrix:main.include", "", [
                "AREA_FILE_SHOW"   => "file",
                "AREA_FILE_SUFFIX" => "inc",
                "EDIT_TEMPLATE"    => "",
                "PATH"             => SITE_TEMPLATE_PATH . "/includes/subtitle__form.php",
            ]); ?>

            <form action="" class="form__send">
                <input name="nameCompany" type="text" placeholder="Название компании*" class="form__send__input"
                       required>
                <input name="name" type="text" placeholder="ФИО*" class="form__send__input" required>
                <input name="email" type="text" placeholder="Email*" class="form__send__input" required>
                <input name="phone" type="text" placeholder="Телефон*" class="form__send__input" required>
                <div class="form__send__input-file">
                    Прикрепить файл. Разрешённые к загрузке файлы: png, jpg, pdf, xlsx, doc, docx, txt
                    <label for="file_input" class="form__send__input-file-button">
                        <img src="<?=SITE_TEMPLATE_PATH?>/images/ph_plus-light.svg" alt=""
                             class="form__send__input-file-img">
                        <span class="form__span">Выбрать файл</span>
                        <input accept="png, jpg, pdf, xlsx, doc, docx, txt" name="userfile[]" id="file_input"
                               type="file" style="display:none" multiple>
                    </label>

                </div>
                <textarea name="comment" type="text" placeholder="Комментарий"
                          class="form__send__input form__send__input-height"></textarea>
                <p class="form__require">* – обязательные поля</p>
                <label for="checkbox" class="check__box">
                    <input name="check" type="checkbox"> Даю согласие на обработку персональных данных. <span> Политика сбора персональных данных.</span>
                </label>
                <button type="submit" class="orange__button from__sendButton">Оставьте заявку</button>
            </form>

            <div class="form__sub form__sended" style="display: none">
                Заявка принята, наш специалист вскоре свяжется с вами
            </div>

        </div>
    </section>

    <style>
        .wholesale {
            margin-top: 30px;
        }

        .form__send__input:required:after {
            background: #000;
        }

        .second__container {
            max-width: 1190px;
            width: 100%;
            margin: 0 auto;
            padding: 0 15px;
        }

        .main__sub {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
            margin-top: 43px;
        }

        .main__title {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 32px;
            font-weight: 700;
            line-height: 44px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 20px;
        }

        .top-block-wrapper {
            display: none;
        }

        .main__line {
            width: 100%;
            height: 1px;
            background: rgb(254, 111, 0);
            color: rgb(254, 111, 0);
            border: none;
        }

        .orange__button {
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


        .wholesale__bg {
            background: url(<?=SITE_TEMPLATE_PATH?>/images/Bg.png);
            padding-top: 91px;
            padding-bottom: 161px;
            background-size: cover;
            background-repeat: repeat;
            background-position: center;
            padding-left: 59px;
            border-radius: 20px;
        }

        .wholesale__container {
            max-width: 1760px;
            width: 100%;
            margin: 0 auto;
            border-radius: 20px;
            overflow: hidden;
            padding: 0 10px;
        }

        .form__container {
            max-width: 988px;
            width: 100%;
            margin: 0 auto;
            padding: 0 15px;
        }

        .wholesale__title {
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 49px;
            font-weight: 700;
            line-height: 67px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 32px;
        }

        .wholesale__sub {
            color: rgb(255, 255, 255);
            font-family: "Open Sans";
            font-size: 30px;
            font-weight: 600;
            line-height: 41px;
            letter-spacing: 2%;
            text-align: left;
            margin-bottom: 48px;
        }

        .second__container-width {
            max-width: 1380px;
        }

        .form {
            margin-top: 90px;
        }

        .form__sub {
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 20px;
            font-weight: 600;
            line-height: 27px;
            letter-spacing: 2%;
            text-align: left;
            margin-top: 48px;
            max-width: 960px;
            width: 100%;
        }

        .form__send {
            margin-top: 50px;
            display: flex;
            flex-direction: column;
            grid-gap: 10px;
        }

        .form__send__input {
            border-radius: 20px !important;
            background: rgb(249, 249, 249);
            color: rgb(0, 0, 0);
            font-family: "Open Sans";
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            width: 100%;
            height: 59px !important;
            border: none;
            outline: none;
            padding-left: 20px;
        }

        .form__send__input::placeholder {
            font-family: "Open Sans";
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
        }

        .form__send__input-file {
            width: 100%;
            height: auto;
            padding-bottom: 15px;
            border-radius: 20px;
            background: rgb(249, 249, 249);
            color: rgb(80, 80, 80);
            font-family: "Open Sans";
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            padding-left: 20px;
            padding-top: 20px;
        }

        .form__send__input-file-button {
            box-sizing: border-box;
            border: 1px solid rgb(80, 80, 80);
            border-radius: 6px;
            width: 181px;
            height: 40px;
            display: flex;
            align-items: center;
            padding-left: 20px;
            margin-top: 15px;
            color: rgb(80, 80, 80);
            font-family: "Open Sans";
            background: rgb(249, 249, 249);
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            cursor: pointer;
        }

        .form__send__input-file-img {
            margin-right: 10px;
            margin-left: 0;
        }

        .form__send__input-height {
            height: 114px;
            padding-top: 20px;
        }

        .form__require {
            color: rgb(80, 80, 80);
            font-family: "Open Sans";
            font-size: 16px;
            font-weight: 400;
            line-height: 22px;
            letter-spacing: 0%;
            text-align: left;
            margin-top: 31px !important;
            margin-bottom: 0px;
        }

        .check__box {
            color: rgb(80, 80, 80);
            font-family: "Open Sans";
            font-size: 16px;
            font-weight: 400;
            line-height: 22px;
            letter-spacing: 0%;
            margin-top: 31px;
            text-align: left;
        }


        .from__sendButton {
            margin-top: 31px;
        }

        .check__box span {
            text-decoration: underline;
        }

        .file__name {
            border: none;
            border-radius: 6px;
            background: rgba(80, 80, 80, 0.15);
            width: 100%;
            display: flex;
            text-align: center;
            margin-top: 10px;
            align-items: center;
            justify-content: center;
            max-width: 136px;
            grid-gap: 10px;
            color: rgb(80, 80, 80);
            font-family: 'Open Sans';
            font-size: 16px;
            font-weight: 300;
            line-height: 120%;
            letter-spacing: 2%;
            text-align: left;
            height: 30px;
            padding: 0 10px;
        }

        .file__name span {
            white-space: nowrap;
            text-overflow: ellipsis;
            width: 110px;
            overflow: hidden;
        }

        .close_svg {
            cursor: pointer;
        }

        .middle > .container {
            padding: 0 30px !important;
        }

        @media (max-width: 1024px) {
            .wholesale__bg {
                background: url(<?=SITE_TEMPLATE_PATH?>/images/bgmobile.png);
                background-repeat: no-repeat;
                background-position: center;
                background-size: contain;
                padding-bottom: 120px;
            }

            .second__container-width {
                max-width: 1190px;
            }

            .wholesale__sub {
                max-width: 559px;
                width: 100%;
            }

            .form {
                margin-top: 72px;
            }

            .wholesale__button {
                max-width: 220px;
                height: 60px;
                font-size: 18px;
                font-weight: 600;
                line-height: 25px;
            }
        }

        @media (max-width: 768px) {
            .wholesale__title {
                font-size: 36px;
                font-weight: 700;
                line-height: 49px;
                margin-bottom: 21px;
            }

            .wholesale__sub {
                font-size: 20px;
                font-weight: 300;
                line-height: 27px;
                margin-bottom: 37px;
                max-width: 331px;
            }

            .form {
                margin-top: 53px;
            }

            .form__title {
                font-size: 25px;
                font-weight: 700;
                line-height: 34px;
            }

            .wholesale__bg {
                height: 326px;
                width: 100%;
                background-size: cover;
                border-radius: 20px;
                padding-top: 59px;
                padding-bottom: 0px;
            }

            .wholesale__button {
                width: 190px;
                height: 50px;
                font-size: 16px;
                font-weight: 600;
                line-height: 22px;
            }

            .form__sub {
                font-size: 20px;
                font-weight: 400;
                line-height: 27px;
                margin-top: 35px;
            }

            .form__send {
                margin-top: 36px;
            }

            .form__send__input {
                font-size: 18px;
                font-weight: 300;
                line-height: 120%;
            }

            .form__send__input::placeholder, .form__send__input-file, .form__send__input-file-button {
                font-size: 15px;
                font-weight: 300;
            }

            .from__sendButton {
                width: 220px;
                height: 60px;
                font-size: 16px;
                font-weight: 600;
                line-height: 22px
            }
        }

        @media (max-width: 560px) {
            .wholesale__bg {
                height: 301px;
                padding-top: 39px;
            }

            .form__container {
                padding: 0;
            }
        }

        @media (max-width: 480px) {
            .wholesale .second__container {
                padding: 0 20px;
            }

            .wholesale__container {
                border-radius: 0;
                overflow: none;
                padding: 0;
            }

            .wholesale__bg {
                border-radius: 0;
                padding-left: 0;
                padding-top: 43px;
                height: 237px;
            }

            .wholesale__title {
                font-size: 24px;
                font-weight: 700;
                line-height: 33px;
                margin-bottom: 15px;
            }

            .wholesale__sub {
                font-size: 14px;
                line-height: 19px;
                margin-bottom: 17px;
            }

            .wholesale__button {
                width: 169px;
                height: 40px;
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
            }

            .form {
                margin-top: 26px;
            }

            .form__title {
                font-size: 20px;
                font-weight: 600;
                line-height: 27px;
            }

            .form__sub {
                font-size: 14px;
                font-weight: 600;
                line-height: 19px;
                margin-top: 25px;
            }

            .form__send__input::placeholder, .form__send__input-file, .form__send__input-file-button {
                font-size: 13px;
                font-weight: 300;
            }

            .form__send__input-file-img {
                width: 17px;
            }

            .form__send__input {
                height: 48px;
            }

            .form__send__input-height {
                height: 114px;
            }

            .form__require {
                font-size: 14px;
                margin-top: 25px !important;
            }

            .check__box {
                font-size: 14px;
                font-weight: 400;
                line-height: 19px;
                margin-top: 25px;
            }

            .from__sendButton {
                width: 195px;
                height: 40px;
                font-size: 16px;
                font-weight: 600;
                line-height: 22px;
                display: block;
                margin: 0 auto;
                margin-top: 25px;
            }
        }

        @media (max-width: 360px) {
            .wholesale__bg {
                padding-top: 43px;
            }

            .wholesale__button {
                margin-left: 100px;
            }

            .form__title {
                margin-bottom: 10px;
            }

            .form__sub {
                margin-top: 19px;
            }

            .form__send {
                margin-top: 17px;
            }
        }

    </style>
    <script src="jquery-3.6.3.js"></script>
    <script>

        document.querySelector("#content").prepend(document.querySelector(".wholesale"))

        document.querySelector(".wholesale__button").addEventListener("click", () => {
            document.querySelector("#scroll__to").scrollIntoView({
                behavior: 'smooth',
                block   : 'start'
            });
        })
        let arrayFiles = []
        document.querySelector('#file_input').addEventListener('change', function() {

            if(document.querySelector('#file_input').value) {
                let file     = document.querySelector('#file_input').value
                let arr      = file.split("\\")
                let nameFile = arr[arr.length - 1]
                console.log(document.querySelector('#file_input').files)
                const input = document.createElement("input")
                const label = document.createElement("label")


                input.type              = "file"
                input.name              = "userfile[]"
                label.dataset.inputFile = "has_file"
                input.style.display     = "none"
                label.classList.add("file__name")
                label.innerHTML = `<span>${nameFile}</span> <svg class="close_svg" width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
				<path fill-rule="evenodd" clip-rule="evenodd" d="M0.557783 0.557783C0.674971 0.440741 0.833824 0.375 0.99945 0.375C1.16508 0.375 1.32393 0.440741 1.44112 0.557783L11.4411 10.5578C11.5025 10.615 11.5518 10.684 11.5859 10.7607C11.6201 10.8373 11.6385 10.9201 11.6399 11.004C11.6414 11.0879 11.626 11.1713 11.5946 11.2491C11.5631 11.3269 11.5163 11.3976 11.457 11.457C11.3976 11.5163 11.3269 11.5631 11.2491 11.5946C11.1713 11.626 11.0879 11.6414 11.004 11.6399C10.9201 11.6385 10.8373 11.6201 10.7607 11.5859C10.684 11.5518 10.615 11.5025 10.5578 11.4411L0.557783 1.44112C0.440741 1.32393 0.375 1.16508 0.375 0.99945C0.375 0.833824 0.440741 0.674971 0.557783 0.557783Z" fill="#505050"/>
				<path fill-rule="evenodd" clip-rule="evenodd" d="M11.4417 0.557783C11.5587 0.674971 11.6245 0.833825 11.6245 0.99945C11.6245 1.16508 11.5587 1.32393 11.4417 1.44112L1.4417 11.4411C1.32322 11.5515 1.16652 11.6116 1.0046 11.6088C0.842682 11.6059 0.688194 11.5403 0.573683 11.4258C0.459172 11.3113 0.393579 11.1568 0.390722 10.9949C0.387866 10.833 0.447968 10.6763 0.558368 10.5578L10.5584 0.557783C10.6756 0.440741 10.8344 0.375 11 0.375C11.1657 0.375 11.3245 0.440741 11.4417 0.557783Z" fill="#505050"/>
				</svg>`
                label.append(input)
                input.files = document.querySelector('#file_input').files
                document.querySelector(".form__send__input-file").insertBefore(label, document.querySelector(".form__send__input-file-button"))
                arrayFiles.push(label)
            }
            arrayFiles.forEach((elem) => {
                elem.addEventListener("click", (e) => {
                    e.preventDefault();
                })
            })
            arrayFiles.forEach((elem) => {
                elem.querySelector(".close_svg").addEventListener("click", () => {
                    elem.remove();
                })
            })
        })

        document.querySelector(".from__sendButton").addEventListener("click", (e) => {
            e.preventDefault();

            let send = true;

            document.querySelector("input[name='phone']").style.borderColor       = "transparent";
            document.querySelector("input[name='email']").style.borderColor       = "transparent";
            document.querySelector("input[name='name']").style.borderColor        = "transparent";
            document.querySelector("input[name='nameCompany']").style.borderColor = "transparent";

            if(document.querySelector("input[name='name']").value === "") {
                document.querySelector("input[name='name']").style.borderColor = "red"
                send                                                           = false;
            }

            if(document.querySelector("input[name='nameCompany']").value === "") {
                document.querySelector("input[name='nameCompany']").style.borderColor = "red";
                send                                                                  = false;
            }

            if(document.querySelector("input[name='email']").value === "") {
                document.querySelector("input[name='email']").style.borderColor = "red";
                send                                                            = false;
            }

            if(document.querySelector("input[name='phone']").value === "") {
                document.querySelector("input[name='phone']").style.borderColor = "red";
                send                                                            = false;
            }

            if(send) {

                if(!$("input[name='check']").is(':checked')) {
                    alert('Требуется согласие на обработку персональных данных');
                    send = false;
                }
            }

            if(send) {

                $.ajax({
                    url        : '/ajax/sendForm.php',
                    dataType   : 'json',
                    type       : 'POST',
                    data       : new FormData($('.form__send')[0]),
                    processData: false,
                    contentType: false,
                    success    : function(rData) {

                        if(rData.result) {

                            $('.form__send').hide();
                            $('.main__line + .form__sub').hide();

                            $('.form__sended').show();
                            ym(101292959,'reachGoal','zayavka');

                        } else {

                        }
                    }
                });
            }
        })
    </script>
<? require($_SERVER["DOCUMENT_ROOT"] . "/bitrix/footer.php"); ?>
<?php
if (ini_get('short_open_tag') == 0 && strtoupper(ini_get('short_open_tag')) != 'ON')
{
	die('Error: short_open_tag parameter must be turned on in php.ini');
}

error_reporting(E_ALL & ~E_NOTICE & ~E_STRICT & ~E_DEPRECATED);

@ini_set('pcre.backtrack_limit', 1024 * 1024);

define('IP_LIMIT_DEFAULT', '#IP' . '_LIMIT_PLACEHOLDER#');
define('IP_LIMIT', '#IP_LIMIT_PLACEHOLDER#');
define('INIT_TIMESTAMP', '#INIT_TIMESTAMP#');

if (getenv('BITRIX_VA_VER'))
{
	define('VMBITRIX', 'defined');
}

if (version_compare(phpversion(), '7.4', '<'))
{
	die('Error: PHP version 7.4 or higher is required');
}

if (realpath(dirname(__FILE__)) != realpath($_SERVER['DOCUMENT_ROOT']))
{
	die('Error: this script must be started from Web Server\'s DOCUMENT ROOT');
}

if (file_exists($_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.txt') && file_exists($_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.php'))
{
	unlink($_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.txt');
}

define("START_EXEC_TIME", microtime(true));
define("STEP_TIME", defined('VMBITRIX') ? 30 : 15);
define('RESTORE_FILE_LIST', $_SERVER['DOCUMENT_ROOT'] . '/bitrix/tmp/restore.file_list.php');
define('RESTORE_FILE_DIR', $_SERVER['DOCUMENT_ROOT'] . '/bitrix/tmp/restore.removed');
define('RESTORE_CLOUD_FILE_LIST', file_exists($_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.txt') ? $_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.txt' : $_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud.php');
define('RESTORE_CLOUD_FILE_LIST_404', $_SERVER['DOCUMENT_ROOT'] . '/bitrix/restore_cloud_404.php');

$strWarning = '';
$mb_overload_value = null;

if (function_exists('mb_internal_encoding'))
{
	$mb_overload_value = ini_get("mbstring.func_overload");
	switch ($mb_overload_value)
	{
		case 0:
			$bUTF_serv = false;
			break;
		case 2:
			$bUTF_serv = mb_internal_encoding() == 'UTF-8';
			break;
		default:
			die('PHP parameter mbstring.func_overload=' . ini_get("mbstring.func_overload") . '. The only supported values are 0 or 2.');
	}
	mb_internal_encoding('ISO-8859-1');
}
else
{
	$bUTF_serv = false;
}

if (!function_exists('htmlspecialcharsbx'))
{
	function htmlspecialcharsbx($string, $flags = ENT_COMPAT)
	{
		//function for php 5.4 where default encoding is UTF-8
		return htmlspecialchars($string, $flags, "ISO-8859-1");
	}
}

define('DEBUG', file_exists(dirname(__FILE__) . '/restore.debug'));

ob_start();

if (isset($_REQUEST['lang']))
{
	$lang = $_REQUEST['lang'];

	if (!in_array($lang, ['ru', 'en', 'de']))
	{
		$lang = 'en';
	}
}
elseif (preg_match('#ru#i', $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''))
{
	$lang = 'ru';
}
elseif (preg_match('#de#i', $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? ''))
{
	$lang = 'de';
}
else
{
	$lang = 'en';
}

define("LANG", $lang);

if (!headers_sent())
{
	header("Content-type:text/html; charset=utf-8");
}

$dbconn = $_SERVER['DOCUMENT_ROOT'] . "/bitrix/php_interface/dbconn.php";
$arc_name = $_REQUEST["arc_name"] ?? '';

if (LANG == 'ru')
{
	$MESS = [
		"BEGIN" => "
		<p>
		<ul>
		<li>Перейдите в административную панель своего сайта на страницу <b>Настройки &gt; Инструменты &gt; Резервное копирование</b>
		<li>Создайте полную резервную копию, которая будет включать <b>публичную часть</b>, <b>ядро</b> и <b>базу данных</b>
		</ul>
		<a href='https://dev.1c-bitrix.ru/~4thxV' target='_blank'>Документация</a>
		</p>
		",
		"ARC_DOWN" => "Скачать резервную копию с другого сайта",
		"ARC_DOWN_BITRIXCLOUD" => "Развернуть резервную копию из облака &quot;1С-Битрикс&quot;",
		"BITRIXCLOUD_KEYS" => "Обновление ключей доступа к файлам в облаке",
		"LICENSE_KEY" => "Ваш лицензионный ключ:",
		"ARC_LOCAL_NAME" => "Имя архива:",
		"DB_SELECT" => "Выберите дамп БД:",
		"DB_SETTINGS" => "Параметры подключения к базе данных",
		"DB_SKIP" => "Пропустить восстановление базы",
		"SKIP" => "Пропустить",
		"DELETE_FILES" => "Удалить локальную резервную копию и служебные скрипты",
		"ARC_DOWN_URL" => "Ссылка на архив:",
		"TITLE0" => "Подготовка архива",
		"TITLE1" => "Загрузка резервной копии",
		"TITLE_PROCESS1" => "Распаковка архива",
		"FILE_IS_ENC" => "Архив зашифрован, для продолжения распаковки необходимо ввести пароль (с учетом регистра и пробелов): ",
		"WRONG_PASS" => "Введенный пароль неверен",
		"ENC_KEY" => "Пароль: ",
		"TITLE_PROCESS2" => "Выполняется восстановление базы данных",
		"TITLE2" => "Восстановление базы данных",
		"TITLE3" => "Загрузка файлов из облака",
		"ARC_SKIP" => "Архив уже распакован",
		"ARC_SKIP_DESC" => "переход к восстановлению базы данных",
		"ARC_NAME" => "Архив загружен в корневую папку сервера",
		"ARC_DOWN_PROCESS" => "Загружается:",
		"ERR_LOAD_FILE_LIST" => "Ошибочный ответ от сервиса 1С-Битрикс",
		"ARC_LOCAL" => "Загрузить с локального диска",
		"ARC_LOCAL_WARN" => "Загрузите все части многотомного архива",
		"ERR_NO_PARTS" => "Доступны не все части многотомного архива.<br>Общее число частей: ",
		"BUT_TEXT1" => "Далее",
		"BUT_TEXT_BACK" => "Назад",
		"DUMP_RETRY" => "Попробовать снова",
		"USER_NAME" => "Имя пользователя",
		"USER_PASS" => "Пароль",
		"SEARCHING_UNUSED" => "Поиск посторонних файлов в ядре...",
		"BASE_NAME" => "Имя базы данных",
		"BASE_HOST" => "Сервер баз данных",
		"BASE_RESTORE" => "Восстановить",
		"ERR_EXTRACT" => "Ошибка",
		"ERR_MSG" => "Ошибка!",
		"LICENSE_NOT_FOUND" => "Лицензионный ключ не найден",
		"SELECT_ARC" => "Выберите архив",
		"CNT_PARTS" => "частей",
		"ARC_LIST_EMPTY" => "Нет резервных копий, связанных с этим ключом",
		"ERR_UNKNOWN" => "Неизвестный ответ сервера",
		"ERR_UPLOAD" => "Не удалось загрузить файл на сервер",
		"ERR_DUMP_RESTORE" => "Ошибка восстановления базы данных",
		"ERR_CREATE_DB" => "Ошибка создания базы",
		"ERR_TAR_TAR" => "Присутствуют файлы с расширением tar.tar. Вместо них должны быть архивы с номерами: tar.1, tar.2 и т.д.",
		"FINISH" => "Операция выполнена успешно",
		"FINISH_MSG" => "Операция восстановления системы завершена.",
		"FINISH_BTN" => "Перейти на сайт",
		"BASE_CREATE_DB" => "Создать базу данных если не существует",
		"BASE_CLOUDS" => "Файлы из облачных хранилищ:",
		"BASE_CLOUDS_Y" => "сохранить локально",
		"BASE_CLOUDS_N" => "оставить в облаке",
		"FINISH_ERR_DELL" => "Не удалось удалить все временные файлы! Обязательно удалите их вручную.",
		"FINISH_ERR_DELL_TITLE" => "Ошибка удаления файлов",
		"NO_READ_PERMS" => "Нет прав на чтение корневой папки сайта",
		"UTF8_ERROR1" => "Сайт работал в кодировке UTF-8. Конфигурация сервера не соответствует требованиям.<br>Для продолжения установите настройки PHP: mbstring.func_overload=2 и mbstring.internal_encoding=UTF-8.",
		"UTF8_ERROR2" => "Сайт работал в однобайтовой кодировке, а конфигурация сервера рассчитана на кодировку UTF-8.<br>Для продолжения установите настройки PHP: mbstring.func_overload=0 или mbstring.internal_encoding=ISO-8859-1.",
		"FUNC_OVERLOAD_ERROR" => "Версия вашего продукта не поддерживает настройку PHP mbstring.func_overload, отличную от нуля. Для продолжения установите mbstring.func_overload = 0",
		"DOC_ROOT_WARN" => "Во избежание проблем с доступом был переписан путь к корню сайта в настройках сайтов. Проверьте настройки сайтов.",
		"CDN_WARN" => "Ускорение CDN было отключено т.к. текущий домен не соответствует домену из настроек CDN.",
		"HOSTS_WARN" => "Было отключено ограничение по доменам в модуле проактивной защиты т.к. текущий домен попадает под ограничения.",
		"WARN_CLEARED" => "При распаковке ядра были обнаружены файлы, которых не было в архиве. Эти файлы перенесены в /bitrix/tmp/restore.removed",
		"WARN_SITES" => "Вы распаковали многосайтовый архив, файлы дополнительных сайтов следует скопировать вручную из папки /bitrix/backup/sites",
		"WARNING" => "Внимание!",
		"DBCONN_WARN" => "Данные подключения взяты из .settings.php. Если их не изменить, будет переписана база данных текущего сайта.",
		"HTACCESS_RENAMED_WARN" => "Файл .htaccess из архива был сохранен в корне сайта под именем .htaccess.restore, т.к. он может содержать директивы, недопустимые на данном сервере.",
		"HTACCESS_WARN" => "Файл .htaccess из архива был сохранен в корне сайта под именем .htaccess.restore, т.к. он может содержать директивы, недопустимые на данном сервере. В корне сайта создан .htaccess по умолчанию. Измените его вручную через FTP.",
		"HTACCESS_ERR_WARN" => "Файл .htaccess из архива был сохранен в корне сайта под именем .htaccess.restore, т.к. он может содержать директивы, недопустимые на данном сервере. <br> Не удалось создать корне сайта .htaccess по умолчанию. Переименуйте файл .htaccess.restore в .htaccess через FTP.",
		"ERR_CANT_DECODE" => "Невозможно восстановить архив т.к. он содержит файлы, имена которых нужно перекодировать, а модуль mbstring недоступен.",
		"ERR_CANT_DETECT_ENC" => "Невозможно восстановить архив т.к. он содержит файлы с именами в неизвестной кодировке:",
		'TAR_ERR_FILE_OPEN' => 'Не удалось открыть файл: ',
		"ARC_DOWN_OK" => "Все части архива загружены",
		"LOADER_SUBTITLE1" => "Загрузка резервной копии",
		"LOADER_SUBTITLE1_ERR" => "Ошибка загрузки",
		"LOADER_LOAD_QUERY_DISTR" => "Запрашиваю файл #DISTR#",
		"LOADER_LOAD_CONN2HOST" => "Подключение к серверу #HOST#",
		"LOADER_LOAD_NO_CONN2HOST" => "Не могу соединиться с #HOST#:",
		"LOADER_LOAD_SERVER_ANSWER" => "Ошибка загрузки. Сервер ответил: #ANS#",
		"LOADER_LOAD_SERVER_ANSWER1" => "Ошибка загрузки. У вас нет прав на доступ к этому файлу. Сервер ответил: #ANS#",
		"LOADER_LOAD_LOAD_DISTR" => "Загружаю файл #DISTR#",
		"LOADER_LOAD_ERR_RENAME" => "Не могу переименовать файл #FILE1# в файл #FILE2#",
		"ERROR_CANT_WRITE" => "Не могу записать файл #FILE#. Место на диске: #SPACE#",
		"ERROR_IP_CHANGED" => "IP адрес клиента изменился, продолжение невозможно.",
		"ERROR_INIT_TIMESTAMP" => "Время работы скрипта восстановления истекло. Загрузите новую версию.",
		"LOADER_LOAD_CANT_REDIRECT" => "Ошибочное перенаправление на адрес #URL#. Проверьте адрес для скачивания.",
		"LOADER_LOAD_CANT_OPEN_READ" => "Не могу открыть файл #FILE# на чтение",
		"LOADER_LOAD_LOADING" => "Загружаю файл, дождитесь окончания загрузки...",
		"LOADER_LOAD_FILE_SAVED" => "Файл сохранен: #FILE# [#SIZE# байт]",
		"UPDATE_SUCCESS" => "Обновлено успешно. <a href='?'>Открыть</a>.",
		"LOADER_NEW_VERSION" => "Доступна новая версия скрипта восстановления, но загрузить её не удалось",
	];
}
elseif (LANG == 'de')
{
	$MESS = [
		"BACK" => "Zurück",
		"BEGIN" => "
		<p>
		<ul>
		<li>Öffnen Sie den Administrativen Bereich Ihrer alten Website und wählen Sie <b>Einstellungen &gt; Tools &gt; Backup</b>
		<li>Erstellen Sie ein vollständiges Archiv mit <b>öffentlichen Website-Dateien</b>, <b>Kernel-Dateien</b> und <b>Datenbank-Dump</b>
		</ul>
		<b>Dokumentation:</b> <a href='https://training.bitrix24.com/support/training/course/?COURSE_ID=58&LESSON_ID=5913' target='_blank'>Trainingskurs</a>
		</p>
		",
		"ARC_DOWN" => "Von Remote-Server herunterladen",
		"ARC_DOWN_BITRIXCLOUD" => "Backup aus der Bitrix Cloud wiederherstellen",
		"BITRIXCLOUD_KEYS" => "Refreshing Bitrix Cloud access keys",
		"LICENSE_KEY" => "Ihr Lizenzschlüssel:",
		"ARC_LOCAL_NAME" => "Archivname:",
		"DB_SELECT" => "Datenbank-Dump auswählen:",
		"DB_SETTINGS" => "Datenbank-Einstellungen",
		"DB_SKIP" => "Überspringen",
		"SKIP" => "Überspringen",
		"DELETE_FILES" => "Archiv und temporäre Scripts löschen",
		"ARC_DOWN_URL" => "Archiv-URL:",
		"TITLE0" => "Archiv erstellen",
		"TITLE1" => "Archiv herunterladen",
		"TITLE_PROCESS1" => "Archiv wird entpackt",
		"TITLE_PROCESS2" => "Datenbank wird wiederhergestellt...",
		"FILE_IS_ENC" => "Archiv ist verschlüsselt. Passwort eingeben: ",
		"WRONG_PASS" => "Passwort ist falsch",
		"ENC_KEY" => "Passwort: ",
		"TITLE2" => "Datenbank wiederherstellen",
		"TITLE3" => "Herunterladen von cloud-Dateien",
		"ARC_SKIP" => "Archiv wurde bereits entpackt",
		"ARC_SKIP_DESC" => "Wiederherstellung der Datenbank starten",
		"ARC_NAME" => "Archiv ist im Dokumenten-Root abgespei
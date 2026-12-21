<?
header("Content-Type: application/x-javascript");
$hash = "12345678";
$config = array("appmap" =>
	array("main" => "/elar_app/",
		"left" => "/elar_app/menu.php",
		"settings" => "/elar_app/settings.php",
		"hash" => mb_substr($hash, rand(1, mb_strlen($hash)))
	)
);
echo json_encode($config);
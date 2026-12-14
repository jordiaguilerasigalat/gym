// Generat per scripts/pwa.mjs — no l'edites a mà
const VERSION = "b091a19-mxnofw83";
const CACHE = 'gym-' + VERSION;
const STATIC = 'gym-static';
const BASE = "/gym/";
const IMMUTABLE = ["/gym/_expo/static/js/web/[exerciseId]-4ad8b415d173fa72121590fde6985e4b.js","/gym/_expo/static/js/web/[id]-97677f6eb1058d3f139424a08774f63e.js","/gym/_expo/static/js/web/[id]-c92f80bee32e8e4c32ed85b50676a895.js","/gym/_expo/static/js/web/__common-2ae6fb9766fa89cf3a80f021f7aee34c.js","/gym/_expo/static/js/web/__expo-metro-runtime-a9fced2b09d3b31167a810c1daf30bc7.js","/gym/_expo/static/js/web/_layout-1e215757ca0cfde0044a27487def9f4b.js","/gym/_expo/static/js/web/activitats-5e9ffedd403eb642500010ea0bfa9e29.js","/gym/_expo/static/js/web/ajustos-08cc0aa573373e73966c69e9af1dcf43.js","/gym/_expo/static/js/web/cami-27c8e9f41f381e72d48b3058c06a60ff.js","/gym/_expo/static/js/web/cos-d315292bcb6e498d5b37459f37842484.js","/gym/_expo/static/js/web/editar-pla-fee68a49c59ad6fe729873da68da6cf4.js","/gym/_expo/static/js/web/entrenament-671341b141b3c4ec70b82a0775209ef7.js","/gym/_expo/static/js/web/entry-8dd1d0a791bee90e426b376006338724.js","/gym/_expo/static/js/web/fotos-70f187acd376daf52d3ca27d9048cdbe.js","/gym/_expo/static/js/web/index-7611437769ef9c8d696baa5de43bfd3c.js","/gym/_expo/static/js/web/index-7ddb773d26de35a32ba0e0605ad017fe.js","/gym/_expo/static/js/web/index-bace69df7e3e002013ac8314bc865ea9.js","/gym/_expo/static/js/web/index-f3d7872ed9319490ca671986f94727d8.js","/gym/_expo/static/js/web/llocs-47a89c519d1cf8a4c2a7b41a706a2c06.js","/gym/_expo/static/js/web/mobilitat-78399a36beeddfbf3e9f787321fe5adc.js","/gym/_expo/static/js/web/nou-706a7cb65c5db5078ff1f3cbdae28047.js","/gym/_expo/static/js/web/objectius-3f48f4a5f27469e8726eddd7382e8768.js","/gym/_expo/static/js/web/pla-237821ffe6c38dd19a1b29cd446a5010.js","/gym/_expo/static/js/web/records-c3b07fa3ba11cf61735a436ca376a14a.js","/gym/_expo/static/js/web/revisio-d496aae0f007e02b42a239b6c267f149.js","/gym/assets/assets/exercises/abdomen-0.9afcca9c386497c29ed1273211aae4bb.webp","/gym/assets/assets/exercises/abdomen-1.5f5ac516da7e4ca1e1922f6ded4575dd.webp","/gym/assets/assets/exercises/bessons-0.21be381ddbc9802e9b82012da3a5e004.webp","/gym/assets/assets/exercises/bessons-1.2aa112850a061127370df036d05bcfa7.webp","/gym/assets/assets/exercises/curl-biceps-0.de3bf4f59edf231e3ce89d2f647e197e.webp","/gym/assets/assets/exercises/curl-biceps-1.0b8d862cbda6034786c524c2892e191c.webp","/gym/assets/assets/exercises/curl-femoral-0.ad7d59b60bd72cb508d340fcaa231fbf.webp","/gym/assets/assets/exercises/curl-femoral-1.50a70cf737b2cc6ae1cfa6fa2a504af0.webp","/gym/assets/assets/exercises/elevacions-laterals-0.c3891d84c64c8f09abba741c5665e3cc.webp","/gym/assets/assets/exercises/elevacions-laterals-1.c50ccedf7d8f4d74fc906434dc40e3f4.webp","/gym/assets/assets/exercises/esquat-0.4edefd89c1f35de116053922e9a5e6fa.webp","/gym/assets/assets/exercises/esquat-1.84e65e3cd2bcf32a4e8b16adc3025037.webp","/gym/assets/assets/exercises/extensio-triceps-0.3bfb4670b666004387590d03d7d9de59.webp","/gym/assets/assets/exercises/extensio-triceps-1.78dd22df5241face988b569ef6798029.webp","/gym/assets/assets/exercises/gambades-0.d76f69366e0b0e3351623a0c1f3f4535.webp","/gym/assets/assets/exercises/gambades-1.3a5395486c59e90f679931a37b03ed29.webp","/gym/assets/assets/exercises/jalo-pit-0.813973b0a52162b058723dfd6254d834.webp","/gym/assets/assets/exercises/jalo-pit-1.19d49f3f1a3d33fe9309fa794534e60e.webp","/gym/assets/assets/exercises/lib-abductors-0.137a96a77f9308649ae69388ebcd7ac0.webp","/gym/assets/assets/exercises/lib-abductors-1.5f2188b50246496d27c74ceaa83d3836.webp","/gym/assets/assets/exercises/lib-adductors-0.7c599e9dcc917d45c7fa832ee9272800.webp","/gym/assets/assets/exercises/lib-adductors-1.c758f1ad432f216493e8fb5228e1fa43.webp","/gym/assets/assets/exercises/lib-arnold-0.c4eb80f907d72aa5418996a5597838b8.webp","/gym/assets/assets/exercises/lib-arnold-1.03252a2995f11263aa8fb6fbf57761e2.webp","/gym/assets/assets/exercises/lib-bessons-assegut-0.703faa36204d02c69a5c70acf8fb03eb.webp","/gym/assets/assets/exercises/lib-bessons-assegut-1.6888c4e2b9eed07de6f5967cf1ae430b.webp","/gym/assets/assets/exercises/lib-bessons-dret-0.ba5ace2ab62340010ba4d0135569a5de.webp","/gym/assets/assets/exercises/lib-bessons-dret-1.1fa3f6e370c3d343d0ed5d6ee6246a2b.webp","/gym/assets/assets/exercises/lib-bessons-manuella-0.cff0372ceb570b05bf16efcd93e5fce3.webp","/gym/assets/assets/exercises/lib-bessons-manuella-1.9a19fce6ce7265a57c1e89975eefe81f.webp","/gym/assets/assets/exercises/lib-bulgar-0.ca1d7b8d5d3aa3a179c1d8ee1a110db1.webp","/gym/assets/assets/exercises/lib-bulgar-1.6df10269f3998a02416ce56022890d57.webp","/gym/assets/assets/exercises/lib-contractora-0.46a0fdb88d09b6e83211dbfde71f2e17.webp","/gym/assets/assets/exercises/lib-contractora-1.5effce3ea794e5eb35c9c22c5de0e7e2.webp","/gym/assets/assets/exercises/lib-creuats-politja-0.6aec12cc21d163bec84d7c31d1898008.webp","/gym/assets/assets/exercises/lib-creuats-politja-1.772a628cfc56a6848dfe915bdbda3dbe.webp","/gym/assets/assets/exercises/lib-crunch-0.056636f9f087fb372177abfcc9ed52f9.webp","/gym/assets/assets/exercises/lib-crunch-1.4da45fe71c433036316ab42a98cc69f4.webp","/gym/assets/assets/exercises/lib-curl-barra-0.50f38b54414349e5277dd7e0b3051b7f.webp","/gym/assets/assets/exercises/lib-curl-barra-1.543ae976e13a309e9e4fc8e08b118ece.webp","/gym/assets/assets/exercises/lib-curl-inclinat-0.47187d507c0134ec81dfd01838739f7f.webp","/gym/assets/assets/exercises/lib-curl-inclinat-1.1a5a2fddf3dcdb428a192a1fb2314308.webp","/gym/assets/assets/exercises/lib-curl-martell-0.bc006e6c1c04bfbb9bb626c3a63eb42a.webp","/gym/assets/assets/exercises/lib-curl-martell-1.6890a4f7e776adbb966882b38adb833f.webp","/gym/assets/assets/exercises/lib-curl-politja-0.38a5cd55c89e8ed6ba55da2d5f814fc8.webp","/gym/assets/assets/exercises/lib-curl-politja-1.4f44a2cfd2caf1eb2504a9d6dfe36a4d.webp","/gym/assets/assets/exercises/lib-dead-bug-0.64110435b9ca6aa63e08f8d25c5f1b84.webp","/gym/assets/assets/exercises/lib-dead-bug-1.4fbe9de58371b8257314d9aae0ad7af9.webp","/gym/assets/assets/exercises/lib-dominades-0.94fabf01deec716208e21b6e0b0f4bdc.webp","/gym/assets/assets/exercises/lib-dominades-1.1e1f2916d1ddc9271cd15c4074aadbc1.webp","/gym/assets/assets/exercises/lib-dominades-assistides-0.b8177949ee4a43929dc0e86df65a4af7.webp","/gym/assets/assets/exercises/lib-dominades-assistides-1.c8ee701a0420660d57d0ce24d7e912a4.webp","/gym/assets/assets/exercises/lib-elevacions-frontals-0.e61017d3f607334af1c01bb7a26d34c7.webp","/gym/assets/assets/exercises/lib-elevacions-frontals-1.c432c7af5ac1a57c74c7e062264d0662.webp","/gym/assets/assets/exercises/lib-esquat-goblet-0.de2794bc452ded572d8e75edbac96a71.webp","/gym/assets/assets/exercises/lib-esquat-goblet-1.9bcf32e554243e2bb227ef4d0ec7a91a.webp","/gym/assets/assets/exercises/lib-extensio-quadriceps-0.c0689d33153219cad176aa16920ad0a1.webp","/gym/assets/assets/exercises/lib-extensio-quadriceps-1.5e056aaac2b2422a3c04d5440daa041b.webp","/gym/assets/assets/exercises/lib-face-pull-0.dd53c06ef4453f3cc0be72ff5f50ad23.webp","/gym/assets/assets/exercises/lib-face-pull-1.6a1f912dbfd27c3327e691f1582a39c6.webp","/gym/assets/assets/exercises/lib-flexions-0.da19cfd4489d43eb3d63e641fd3a5e57.webp","/gym/assets/assets/exercises/lib-flexions-1.bd2645ecf579eb660c777c439628a3da.webp","/gym/assets/assets/exercises/lib-flexions-declinades-0.790b31945d12bdc9dfbb5978b71225d5.webp","/gym/assets/assets/exercises/lib-flexions-declinades-1.6e6c1a244828265f7cfd184b1232dc21.webp","/gym/assets/assets/exercises/lib-flexions-diamant-0.a1737d0c8f7b237d346ac92da7def54a.webp","/gym/assets/assets/exercises/lib-flexions-diamant-1.341b19f4e19d8de6332b106d04d8ac98.webp","/gym/assets/assets/exercises/lib-flexions-inclinades-0.9e420eab202ed990c025d7c7c0b3bc30.webp","/gym/assets/assets/exercises/lib-flexions-inclinades-1.e49c101315dea579e019295ce13913c2.webp","/gym/assets/assets/exercises/lib-flexions-pica-0.5f1e721cd988c93443f9c3108c2eb77e.webp","/gym/assets/assets/exercises/lib-flexions-pica-1.f639bfe672dc2ccdaa2e25cda7466e67.webp","/gym/assets/assets/exercises/lib-fons-0.66b66f0a00504a999e88b8d3b784cae4.webp","/gym/assets/assets/exercises/lib-fons-1.0adfad623bb767e367c2511bc4d0b0b2.webp","/gym/assets/assets/exercises/lib-fons-banc-0.74bd1205c1ed6ab009e6dea860f85dff.webp","/gym/assets/assets/exercises/lib-fons-banc-1.5a179f13c6fc1363702eeca784df5d10.webp","/gym/assets/assets/exercises/lib-hack-0.fd66de4158b4ffd808c440bd436070c7.webp","/gym/assets/assets/exercises/lib-hack-1.d905befb612e68c345d1b33ba52da948.webp","/gym/assets/assets/exercises/lib-hip-thrust-0.7b38447de456b08fbd9cda1895dbe2d0.webp","/gym/assets/assets/exercises/lib-hip-thrust-1.78624a5cc18f80af8aed10fc81882198.webp","/gym/assets/assets/exercises/lib-hiperextensions-0.8202affe2882a52efd8c633c92ee4989.webp","/gym/assets/assets/exercises/lib-hiperextensions-1.4896151ccda744d273839c2bec6f8314.webp","/gym/assets/assets/exercises/lib-jalo-estret-0.5b0acabb09e58d05321ec7504e785611.webp","/gym/assets/assets/exercises/lib-jalo-estret-1.f3035aaaf7ed43ff02b24415cfece49a.webp","/gym/assets/assets/exercises/lib-laterals-politja-0.cc549296d22846b75d716beee500dd01.webp","/gym/assets/assets/exercises/lib-laterals-politja-1.545e958b280ecdc3b9b11ca598c0c67f.webp","/gym/assets/assets/exercises/lib-obertures-0.a1f97876dac3a3c8ca65ce8097b7be77.webp","/gym/assets/assets/exercises/lib-obertures-1.c9469a02f4e129b934e3f94445f4c517.webp","/gym/assets/assets/exercises/lib-ocells-0.f33c9606dc93194c1cbe01a1403c2529.webp","/gym/assets/assets/exercises/lib-ocells-1.721ed677753b5e4bda7dd47fea70ec08.webp","/gym/assets/assets/exercises/lib-pallof-0.14ad01400574159f3a2ffb66875d5b42.webp","/gym/assets/assets/exercises/lib-pallof-1.63f1a00f42a18c45f30c9cf01883c6f3.webp","/gym/assets/assets/exercises/lib-pes-mort-0.cf637ba79d245356f6f8648797009d72.webp","/gym/assets/assets/exercises/lib-pes-mort-1.29fa613831cb3d79cc950ed43af66ab8.webp","/gym/assets/assets/exercises/lib-planxa-lateral-0.f95ce01ba0845c586d8f61b0b9b946d5.webp","/gym/assets/assets/exercises/lib-planxa-lateral-1.46cbe544cfd86298b1b75ff27bd281b5.webp","/gym/assets/assets/exercises/lib-pont-glutis-0.56c6c881711eea3ba9da9a2c4ed482d3.webp","/gym/assets/assets/exercises/lib-pont-glutis-1.0e06fd11df5f168db5f3761cab59eede.webp","/gym/assets/assets/exercises/lib-pont-una-cama-0.0749ee21cca9ebe01c2289410accb363.webp","/gym/assets/assets/exercises/lib-pont-una-cama-1.c7c6894004773ded46eb9909cfda6211.webp","/gym/assets/assets/exercises/lib-press-banca-manuelles-0.213b03a36ce863a4a080a130ebebf2eb.webp","/gym/assets/assets/exercises/lib-press-banca-manuelles-1.0a8debdc606ac6c814ec45c3fcd2415e.webp","/gym/assets/assets/exercises/lib-press-espatles-maquina-0.9fd87428a1277bec918e74d173584dbc.webp","/gym/assets/assets/exercises/lib-press-espatles-maquina-1.ea138a84c1262077cd351ae99ca79bea.webp","/gym/assets/assets/exercises/lib-press-frances-0.5cc775461e8f0d51e52fea8150b371a8.webp","/gym/assets/assets/exercises/lib-press-frances-1.74b8120d648288d0055f03aedad54840.webp","/gym/assets/assets/exercises/lib-press-inclinat-barra-0.d4d369694368ad6d071afcd7ca6573ef.webp","/gym/assets/assets/exercises/lib-press-inclinat-barra-1.ccce92e5b27f47a45241db62fd20acaf.webp","/gym/assets/assets/exercises/lib-press-militar-barra-0.6cce91af73b1e84f8fc3f249bb8cf73f.webp","/gym/assets/assets/exercises/lib-press-militar-barra-1.6435532d361bb1afb71bb01caab74b06.webp","/gym/assets/assets/exercises/lib-press-pit-maquina-0.9bd09cc434d796b229b183c081e97598.webp","/gym/assets/assets/exercises/lib-press-pit-maquina-1.c2d39e5629d3cb081d65c9e0b7a2fc05.webp","/gym/assets/assets/exercises/lib-pujades-calaix-0.3777bae9d363e4e864657038b14ab824.webp","/gym/assets/assets/exercises/lib-pujades-calaix-1.15d157a4917451fd97b10e317827d22b.webp","/gym/assets/assets/exercises/lib-pullover-manuella-0.a1ef05d1a15770150b8b1805fc5471d2.webp","/gym/assets/assets/exercises/lib-pullover-manuella-1.220e81168ad1c660c49ab87f64b9a545.webp","/gym/assets/assets/exercises/lib-pullover-politja-0.60aa2cd48a8b66b6066f0f7287704cb9.webp","/gym/assets/assets/exercises/lib-pullover-politja-1.1d523b0324c30f784a5ac3197cd55b69.webp","/gym/assets/assets/exercises/lib-rem-barra-0.732d5b3c576d07cb98ab12e7d52b4f0e.webp","/gym/assets/assets/exercises/lib-rem-barra-1.06a8942785e19714249986c741614ffe.webp","/gym/assets/assets/exercises/lib-rem-manuella-0.539478aae9052a1a8be03b1850d5692d.webp","/gym/assets/assets/exercises/lib-rem-manuella-1.28f1ca8432451776f294877358f1a33c.webp","/gym/assets/assets/exercises/lib-rem-manuelles-0.a580781e663773259fe8f9fbaab8e900.webp","/gym/assets/assets/exercises/lib-rem-manuelles-1.81ac01c4dee86017b5a6b69d11743f11.webp","/gym/assets/assets/exercises/lib-rem-pit-recolzat-0.7409cb5441387ace7b9aeba9bb59828c.webp","/gym/assets/assets/exercises/lib-rem-pit-recolzat-1.ff4f175499dad886ffc16ee345f1a569.webp","/gym/assets/assets/exercises/lib-roda-0.3e56bf0206a6c49af32c045f21090ee7.webp","/gym/assets/assets/exercises/lib-roda-1.9d4ea2f8ac9d55c2421095bca21ae2fd.webp","/gym/assets/assets/exercises/lib-romanes-una-cama-0.73334b61481016e4f665ac60e4c73827.webp","/gym/assets/assets/exercises/lib-romanes-una-cama-1.3c7a43e89571d6a46e7c389380742838.webp","/gym/assets/assets/exercises/lib-triceps-cap-0.b68b8fdf0210f00f14a06c4ac32d3c09.webp","/gym/assets/assets/exercises/lib-triceps-cap-1.c9097697dbb17eb28e0a973933ad4b72.webp","/gym/assets/assets/exercises/lib-triceps-corda-0.c5c910be17a1e9110ceacd9b8b460383.webp","/gym/assets/assets/exercises/lib-triceps-corda-1.8499fe42b2e2fdcf2654ddbf52fa8843.webp","/gym/assets/assets/exercises/planxa-0.5210fabd9968e7a6c0620d2b4c273f2d.webp","/gym/assets/assets/exercises/planxa-1.fcaed3f00e6ea6bbc5bddc4271f9b647.webp","/gym/assets/assets/exercises/premsa-0.072bb0b11737dd5b9916978a53e5b1f5.webp","/gym/assets/assets/exercises/premsa-1.405ce9b4bebd9858f297e37f6b4c90cd.webp","/gym/assets/assets/exercises/press-banca-0.98809db758e01a9272b797cddb48d8c1.webp","/gym/assets/assets/exercises/press-banca-1.c7db8791a9da12cd62bbcc9dd98020e6.webp","/gym/assets/assets/exercises/press-inclinat-0.f6883cf3d7dbf3ce8f04a4e8dcb38b84.webp","/gym/assets/assets/exercises/press-inclinat-1.da4875287501a3410437f7a34525c3f5.webp","/gym/assets/assets/exercises/press-militar-0.22d9702111799ee8f335c75776a7bcdc.webp","/gym/assets/assets/exercises/press-militar-1.ba5bc62cd662781c3a084a3e2db09d26.webp","/gym/assets/assets/exercises/rem-maquina-0.4f1d219555abb8a9f898c9b15f6f5866.webp","/gym/assets/assets/exercises/rem-maquina-1.656f8f5b7e54c426c0e3362d3b9dca0b.webp","/gym/assets/assets/exercises/rem-politja-0.b7a5dddcad38b00451fa6fd849c71aa4.webp","/gym/assets/assets/exercises/rem-politja-1.f01a69d579a2736a7aaaf9eadb0ad60b.webp","/gym/assets/assets/exercises/romanes-barra-0.786681da5fe0d7fb9389d6de3b4e534f.webp","/gym/assets/assets/exercises/romanes-barra-1.a4df2d053c60a987875cb8d293918d5b.webp","/gym/assets/assets/exercises/romanes-manuelles-0.3e5134df2fc3ed7a6b420489e60eda44.webp","/gym/assets/assets/exercises/romanes-manuelles-1.451b9596f8a705af4314d169cef184c0.webp","/gym/assets/assets/images/logo.a61bdbfd41f249353437fa6bf4f213db.png","/gym/assets/assets/stretches/figura-4.5d683fbb4186b3c5660b9b2231b56ff5.webp","/gym/assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","/gym/assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","/gym/assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","/gym/assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","/gym/assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","/gym/assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","/gym/assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","/gym/assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png"];
const REST = ["/gym/apple-touch-icon.png","/gym/favicon.ico","/gym/icon-192.png","/gym/icon-512.png","/gym/","/gym/manifest.webmanifest"];
const isImmutable = (path) => path.startsWith(BASE + '_expo/static/') || path.startsWith(BASE + 'assets/');

// Guarda cada fitxer per separat: si un falla (mala cobertura), no para la instal·lació;
// es descarregarà la primera vegada que es demane.
const fill = (cache, urls) => Promise.allSettled(urls.map((u) => cache.add(u)));

// Els fitxers sense hash (la pàgina, el manifest, les icones) es demanen sempre frescos: si no,
// el navegador o GitHub poden tornar la còpia vella (fins a 10 min) i la versió nova quedaria amb la pàgina antiga.
const fresh = (u) =>
  fetch(u + (u.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(VERSION), { cache: 'no-store' }).then((res) => {
    if (!res.ok) throw new Error(u + ' ' + res.status);
    return res;
  });

// La pàgina és imprescindible i ha de ser d'esta mateixa versió: si no ho és, la instal·lació falla
// i el navegador ho torna a provar més tard (mentrestant continua la versió que tens, que funciona).
async function putPage(cache) {
  const res = await fresh(BASE);
  const text = await res.clone().text();
  if (!text.includes(JSON.stringify(VERSION))) throw new Error('pàgina d’una altra versió');
  await cache.put(BASE, res);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE).then((c) =>
        Promise.all([
          putPage(c),
          Promise.allSettled(REST.filter((u) => u !== BASE).map((u) => fresh(u).then((res) => c.put(u, res)))),
        ]),
      ),
      caches.open(STATIC).then(async (c) => {
        const have = new Set((await c.keys()).map((r) => new URL(r.url).pathname));
        await fill(c, IMMUTABLE.filter((u) => !have.has(u)));
      }),
    ]),
  );
  // No s'activa sola: la pàgina l'activa en obrir l'app o quan toques «Actualitzar».
  // Així mai es barregen fitxers de dues versions.
});

// Avís de «descans acabat» encara que el mòbil estiga bloquejat o estigues en una altra app:
// la pàgina avisa quan comença el descans i el service worker espera (fins a 5 min) i mostra la notificació.
let restToken = 0;
self.addEventListener('message', (event) => {
  if (event.data === 'activar') self.skipWaiting();
  const d = event.data;
  if (!d || typeof d !== 'object') return;
  if (d.type === 'rest-cancel') restToken++;
  if (d.type === 'rest') {
    const token = ++restToken;
    const wait = Math.max(0, Math.min(5 * 60 * 1000, d.endsAt - Date.now()));
    event.waitUntil(
      new Promise((r) => setTimeout(r, wait))
        .then(() => (token === restToken ? self.clients.matchAll({ type: 'window', includeUncontrolled: true }) : null))
        .then((list) => {
          // Si l'app està oberta i visible, ja avisa ella (so i vibració)
          if (!list || list.some((c) => c.visibilityState === 'visible')) return;
          return self.registration.showNotification(d.title || 'Descans acabat', {
            body: d.body || 'A per la següent sèrie!',
            tag: 'gym-descans',
            renotify: true,
            icon: BASE + 'icon-192.png',
            vibrate: [400, 200, 400],
          });
        }),
    );
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('gym-') && k !== CACHE && k !== STATIC).map((k) => caches.delete(k))))
      // Es lleven de la memòria els fitxers que ja no usa cap versió
      .then(() => caches.open(STATIC))
      .then(async (c) => {
        const keep = new Set(IMMUTABLE);
        await Promise.all((await c.keys()).filter((r) => !keep.has(new URL(r.url).pathname)).map((r) => c.delete(r)));
      })
      .then(() => self.clients.claim()),
  );
});

// En tocar una notificació (p. ex. «Descans acabat»), torna a l'app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.includes(BASE));
      return open ? open.focus() : self.clients.openWindow(BASE);
    }),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // Pàgines: la de la versió instal·lada (coincideix amb el seu codi). Les versions noves arriben
  // amb un service worker nou, que es descarrega sencer abans d'activar-se.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE)
        .then((c) => c.match(BASE))
        .then((hit) => hit || fetch(req)),
    );
    return;
  }

  // Fitxers (tenen el hash en el nom): primer la còpia
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(isImmutable(new URL(req.url).pathname) ? STATIC : CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});

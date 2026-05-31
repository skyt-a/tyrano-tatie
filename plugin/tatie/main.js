(function () {
    const getSettings = function () {
        if (!window.TYRANO_TATIE_SETTINGS) {
            window.TYRANO_TATIE_SETTINGS = {
                schemaVersion: 2,
                defaultCharacter: "",
                characters: {},
            };
        }
        return window.TYRANO_TATIE_SETTINGS;
    };

    const getCharacters = function () {
        return getSettings().characters || {};
    };

    const getCharacter = function (name) {
        return getCharacters()[name];
    };

    const defaultAppearanceKey = "default";

    const getAppearances = function (character) {
        if (!character) {
            return {};
        }
        if (character.appearances) {
            return character.appearances;
        }
        if (character.variants) {
            const appearanceKey = character.defaultAppearance || defaultAppearanceKey;
            const appearances = {};
            appearances[appearanceKey] = {
                label: "標準",
                variants: character.variants,
            };
            return appearances;
        }
        return {};
    };

    const getAppearanceKey = function (character, requestedKey) {
        const appearances = getAppearances(character);
        if (requestedKey && appearances[requestedKey]) {
            return requestedKey;
        }
        if (character && character.defaultAppearance && appearances[character.defaultAppearance]) {
            return character.defaultAppearance;
        }
        if (appearances[defaultAppearanceKey]) {
            return defaultAppearanceKey;
        }
        return Object.keys(appearances)[0] || defaultAppearanceKey;
    };

    const getAppearance = function (character, requestedKey) {
        const appearances = getAppearances(character);
        return appearances[getAppearanceKey(character, requestedKey)] || null;
    };

    const resolveVariant = function (name, appearanceKey, variantKey) {
        const character = getCharacter(name);
        if (!character) {
            return {
                character: null,
                appearanceKey: appearanceKey || "",
                appearance: null,
                variant: null,
            };
        }
        const resolvedAppearanceKey = getAppearanceKey(character, appearanceKey);
        const appearance = getAppearance(character, resolvedAppearanceKey);
        const variants = appearance && appearance.variants ? appearance.variants : {};
        return {
            character: character,
            appearanceKey: resolvedAppearanceKey,
            appearance: appearance,
            variant: variants[variantKey] || null,
        };
    };

    const getVariant = function (name, appearanceKey, variantKey) {
        if (arguments.length === 2) {
            variantKey = appearanceKey;
            appearanceKey = "";
        }
        return resolveVariant(name, appearanceKey, variantKey).variant;
    };

    const numberOr = function (value, fallback) {
        const parsed = parseFloat(value);
        if (Number.isFinite(parsed)) {
            return parsed;
        }
        return fallback;
    };

    const ensureFrame = function (variant) {
        if (!variant.frame) {
            variant.frame = {};
        }
        if (!variant.frame.positions) {
            variant.frame.positions = {};
        }
        ["left", "center", "right"].forEach(function (key) {
            if (!variant.frame.positions[key]) {
                variant.frame.positions[key] = { left: 0, top: 0 };
            }
            variant.frame.positions[key].left = numberOr(variant.frame.positions[key].left, 0);
            variant.frame.positions[key].top = numberOr(variant.frame.positions[key].top, 0);
        });
        variant.frame.width = numberOr(variant.frame.width, 632);
        variant.frame.height = numberOr(variant.frame.height, 843);
        return variant.frame;
    };

    const resolvePosition = function (frame, positionKey) {
        const positions = frame.positions || {};
        return positions[positionKey] || positions.center || { left: 0, top: 0 };
    };

    const once = function (fn) {
        let called = false;
        return function () {
            if (called) {
                return;
            }
            called = true;
            fn();
        };
    };

    const cutTime = function (kag, time) {
        return Math.max(parseInt(kag.cutTimeWithSkip(time), 10) || 0, 0);
    };

    const sameNumber = function (left, right) {
        return Math.abs(numberOr(left, 0) - numberOr(right, 0)) < 0.5;
    };

    const normalizeSrc = function (src) {
        return decodeURIComponent(String(src || ""))
            .replace(/\\/g, "/")
            .replace(/^\.\//, "");
    };

    const srcMatches = function (currentSrc, targetSrc) {
        const current = normalizeSrc(currentSrc);
        const target = normalizeSrc(targetSrc);
        return current === target || current.endsWith(target) || target.endsWith(current);
    };

    const appendCacheKey = function (url, key) {
        if (!key) {
            return url;
        }
        return url + (String(url).indexOf("?") === -1 ? "?" : "&") + "_tatie_cache=" + encodeURIComponent(key);
    };

    const storageUrlForVariant = function (variant) {
        return appendCacheKey($.parseStorage(variant.storage, "fgimage"), variant.cacheKey);
    };

    const getBaseImage = function (jChara) {
        const jImages = jChara.find("img.chara_img");
        const jActiveImages = jImages.not(".chara-mod-animation");
        return jActiveImages.length ? jActiveImages.last() : jImages.last();
    };

    const isSameFrame = function (jChara, frame, position) {
        return sameNumber(jChara.css("left"), position.left) &&
            sameNumber(jChara.css("top"), position.top) &&
            sameNumber(jChara.css("width"), frame.width) &&
            sameNumber(jChara.css("height"), frame.height);
    };

    const cleanupCharaAnimationArtifacts = function (name, jChara) {
        jChara.find(".chara-mod-animation").remove();
        $("[data-tatie-snapshot]").filter(function () {
            return $(this).attr("data-tatie-snapshot") === name;
        }).remove();
    };

    const applyCharaFrame = function (kag, name, variant, frame, position, pm, jChara) {
        const cpm = kag.stat.charas[name];
        jChara.attr("data-tatie-appearance", pm.appearance);
        jChara.attr("data-tatie-variant", pm.variant);
        jChara.attr("data-tatie-position", pm.position);
        jChara.css({
            width: frame.width + "px",
            height: frame.height + "px",
            left: position.left + "px",
            top: position.top + "px",
        });
        jChara.find("img.chara_img").css({
            width: frame.width + "px",
            height: frame.height + "px",
        });
        jChara.find("img.part").css({
            width: frame.width + "px",
            height: frame.height + "px",
        });
        if (pm.reflect !== "") {
            cpm.reflect = pm.reflect === "true" ? "true" : "false";
        }
        if (cpm.reflect === "true") {
            jChara.addClass("reflect");
        } else {
            jChara.removeClass("reflect");
        }
        cpm.storage = variant.storage;
        cpm.width = frame.width;
        cpm.height = frame.height;
        cpm.is_show = "true";
        cpm.layer = pm.layer;
        cpm.tatie_appearance = pm.appearance;
        cpm.tatie_variant = pm.variant;
    };

    const createCharaNode = function (kag, name, variant, frame, position, pm, preloadImages) {
        const storageUrl = storageUrlForVariant(variant);
        const cpm = kag.stat.charas[name];
        const jCharaRoot = $("<div></div>");
        const jCharaBaseImg = $("<img />");

        preloadImages.push(storageUrl);

        jCharaRoot.css({
            position: "absolute",
            display: "none",
            width: frame.width + "px",
            height: frame.height + "px",
            "z-index": 1,
            top: position.top + "px",
            left: position.left + "px",
        });
        jCharaRoot.attr("data-tatie-appearance", pm.appearance);
        jCharaRoot.attr("data-tatie-variant", pm.variant);
        jCharaRoot.attr("data-tatie-position", pm.position);

        jCharaBaseImg.attr("src", storageUrl);
        jCharaBaseImg.addClass("chara_img");
        jCharaBaseImg.css({
            width: frame.width + "px",
            height: frame.height + "px",
        });
        jCharaRoot.append(jCharaBaseImg);

        const charaLayer = cpm._layer || {};
        for (const key in charaLayer) {
            const partMap = charaLayer[key];
            const currentPartId = partMap.current_part_id;
            let currentPart = partMap[currentPartId];
            if (currentPartId === "allow_storage") {
                currentPart = { storage: partMap.allow_storage, visible: "true" };
            }
            if (!currentPart) {
                continue;
            }

            const jImg = $("<img />");
            let partStorage;
            if (currentPart.storage === "none") {
                partStorage = "./tyrano/images/system/transparent.png";
            } else {
                partStorage = $.parseStorage(currentPart.storage, "fgimage");
                preloadImages.push(partStorage);
            }
            jImg.attr("src", partStorage);
            jImg.css({
                position: "absolute",
                left: 0,
                top: 0,
                width: "100%",
                height: "100%",
                "z-index": partMap.zindex,
            });
            jImg.addClass("part");
            jImg.addClass(key);
            jCharaRoot.append(jImg);
            kag.chara.setFrameAnimation(cpm, key, currentPartId, jImg, preloadImages);
        }

        if (pm.reflect !== "") {
            cpm.reflect = pm.reflect === "true" ? "true" : "false";
        }
        if (cpm.reflect === "true") {
            jCharaRoot.addClass("reflect");
        }

        kag.chara.setPartContainer(jCharaRoot);
        cpm.storage = variant.storage;
        cpm.width = frame.width;
        cpm.height = frame.height;
        cpm.is_show = "true";
        cpm.layer = pm.layer;
        cpm.tatie_appearance = pm.appearance;
        cpm.tatie_variant = pm.variant;

        return jCharaRoot;
    };

    const renderTatie = function (kag, rawPm, options) {
        const pm = $.extend(true, {
            name: "",
            appearance: "",
            variant: "",
            position: "center",
            layer: "0",
            page: "fore",
            time: "500",
            mode: "mod",
            show_only: "false",
            cross: "true",
            reflect: "",
        }, rawPm || {});
        const name = pm.name;
        const resolved = resolveVariant(name, pm.appearance, pm.variant);
        const variant = resolved.variant;
        pm.appearance = resolved.appearanceKey;
        if (!resolved.character) {
            kag.error("undefined_character_variant", pm);
            return false;
        }
        if (!variant) {
            kag.error("undefined_character_variant", pm);
            return false;
        }

        const cpm = kag.stat.charas[name];
        if (!cpm) {
            kag.error("undefined_character", pm);
            return false;
        }

        const frame = ensureFrame(variant);
        const position = resolvePosition(frame, pm.position);
        const totalTime = Math.max(parseInt(pm.time, 10) || 0, 0);
        const onStart = once(options && options.onStart ? options.onStart : function () {});
        const onComplete = once(options && options.onComplete ? options.onComplete : function () {});
        cpm.tatie_token = (cpm.tatie_token || 0) + 1;
        const token = cpm.tatie_token;
        const storageUrl = storageUrlForVariant(variant);
        const isShowMode = pm.mode === "show" || pm.show_only === "true";

        const showChara = function () {
            if (cpm.tatie_token !== token) {
                onComplete();
                return;
            }

            const preloadImages = [];
            const jCharaRoot = createCharaNode(kag, name, variant, frame, position, pm, preloadImages);

            kag.preloadAll(preloadImages, function () {
                if (cpm.tatie_token !== token) {
                    onComplete();
                    return;
                }

                const targetLayer = kag.layer.getLayer(pm.layer, pm.page);
                targetLayer.append(jCharaRoot).show();
                jCharaRoot.addClass("tyrano_chara");
                $.setName(jCharaRoot, cpm.name);
                const duration = cutTime(kag, totalTime);
                jCharaRoot.stop(true, true).fadeIn({
                    duration: duration,
                    easing: kag.stat.chara_effect,
                    complete: onComplete,
                });
                onStart();
                if (duration === 0) {
                    onComplete();
                }
            });
        };

        const finishInstantly = function (jChara) {
            applyCharaFrame(kag, name, variant, frame, position, pm, jChara);
            getBaseImage(jChara).attr("src", storageUrl);
            onStart();
            onComplete();
        };

        const animateMoveLikeCharaMove = function (jChara) {
            const duration = cutTime(kag, totalTime);
            if (duration === 0) {
                finishInstantly(jChara);
                return;
            }
            const firstDuration = Math.floor(duration / 2);
            const secondDuration = duration - firstDuration;
            onStart();
            jChara.stop(true, true).fadeTo(firstDuration, 0, function () {
                if (cpm.tatie_token !== token) {
                    onComplete();
                    return;
                }
                applyCharaFrame(kag, name, variant, frame, position, pm, jChara);
                getBaseImage(jChara).attr("src", storageUrl);
                jChara.stop(true, true).fadeTo(secondDuration, 1, onComplete);
            });
        };

        const animateImageLikeCharaMod = function (jChara) {
            const duration = cutTime(kag, totalTime);
            if (duration === 0) {
                finishInstantly(jChara);
                return;
            }
            applyCharaFrame(kag, name, variant, frame, position, pm, jChara);
            const jImg = getBaseImage(jChara);
            if (!jImg.length) {
                finishInstantly(jChara);
                return;
            }
            const jNewImg = jImg.clone();
            jNewImg.removeClass("chara-mod-animation");
            jNewImg.attr("src", storageUrl);
            jNewImg.css({
                opacity: 0,
                width: frame.width + "px",
                height: frame.height + "px",
            });
            jImg.addClass("chara-mod-animation chara-mod-animation_" + name);
            jImg.after(jNewImg);
            onStart();
            if (pm.cross !== "false") {
                jImg.stop(true, true).fadeTo(duration, 0, function () {});
                jNewImg.stop(true, true).fadeTo(duration, 1, function () {
                    jImg.remove();
                    onComplete();
                });
            } else {
                jNewImg.stop(true, true).fadeTo(duration, 1, function () {
                    jImg.stop(true, true).fadeTo(duration, 0, function () {
                        jImg.remove();
                        onComplete();
                    });
                });
            }
        };

        const animateRootCrossfade = function (jChara) {
            const duration = cutTime(kag, totalTime);
            if (duration === 0) {
                finishInstantly(jChara);
                return;
            }
            const jSnapshot = jChara.clone(false);
            jSnapshot
                .removeClass("tyrano_chara")
                .removeClass(name)
                .addClass("tatie-snapshot")
                .attr("data-tatie-snapshot", name)
                .css("pointer-events", "none");
            jChara.after(jSnapshot);
            applyCharaFrame(kag, name, variant, frame, position, pm, jChara);
            getBaseImage(jChara).attr("src", storageUrl);
            jChara.css("opacity", 0).show();
            onStart();
            jSnapshot.stop(true, true).fadeTo(duration, 0, function () {
                jSnapshot.remove();
            });
            jChara.stop(true, true).fadeTo(duration, 1, onComplete);
        };

        const modExistingChara = function (jChara) {
            kag.preload(storageUrl, function () {
                if (cpm.tatie_token !== token) {
                    onComplete();
                    return;
                }
                cleanupCharaAnimationArtifacts(name, jChara);
                jChara.stop(true, true);
                const jImg = getBaseImage(jChara);
                const sameStorage = jImg.length && srcMatches(jImg.attr("src"), storageUrl);
                const sameFrame = isSameFrame(jChara, frame, position);
                if (sameStorage && sameFrame) {
                    finishInstantly(jChara);
                } else if (sameStorage) {
                    animateMoveLikeCharaMove(jChara);
                } else if (sameFrame) {
                    animateImageLikeCharaMod(jChara);
                } else {
                    animateRootCrossfade(jChara);
                }
            });
        };

        const jChara = kag.chara.getCharaContainer(name);
        if (jChara.get(0)) {
            jChara.stop(true, true);
            if (isShowMode && jChara.css("display") !== "none") {
                onStart();
                onComplete();
                return true;
            }
            if (jChara.css("display") === "none") {
                jChara.remove();
                cpm.is_show = "false";
                showChara();
                return true;
            }
            modExistingChara(jChara);
            return true;
        }

        showChara();
        return true;
    };

    const updateExistingCharaCss = function (kag, name, appearanceKey, variantKey, positionKey) {
        if (arguments.length === 4) {
            positionKey = variantKey;
            variantKey = appearanceKey;
            appearanceKey = "";
        }
        const resolved = resolveVariant(name, appearanceKey, variantKey);
        const variant = resolved.variant;
        if (!variant) {
            return;
        }
        const frame = ensureFrame(variant);
        const position = resolvePosition(frame, positionKey);
        const jChara = kag.chara.getCharaContainer(name);
        if (!jChara.get(0)) {
            return;
        }
        jChara.css({
            width: frame.width + "px",
            height: frame.height + "px",
            left: position.left + "px",
            top: position.top + "px",
        });
        jChara.attr("data-tatie-appearance", resolved.appearanceKey);
        jChara.attr("data-tatie-variant", variantKey);
        jChara.attr("data-tatie-position", positionKey);
        jChara.find("> img.chara_img").css({
            width: frame.width + "px",
            height: frame.height + "px",
        });
        const cpm = kag.stat.charas[name];
        if (cpm) {
            cpm.width = frame.width;
            cpm.height = frame.height;
            cpm.tatie_appearance = resolved.appearanceKey;
            cpm.tatie_variant = variantKey;
        }
    };

    const tatieTag = {
        vital: ["name", "variant"],
        pm: {
            name: "",
            appearance: "",
            variant: "",
            position: "center",
            layer: "0",
            page: "fore",
            time: "500",
            wait: "false",
            mode: "mod",
            show_only: "false",
            cross: "true",
            reflect: "false",
        },
        start: function (pm) {
            const kag = this.kag;
            const shouldWait = pm.wait !== "false";
            const nextOrder = once(function () {
                kag.cancelWeakStop();
                kag.ftag.nextOrder();
            });
            const finish = function () {
                if (shouldWait) {
                    nextOrder();
                }
            };
            const started = function () {
                if (!shouldWait) {
                    nextOrder();
                }
            };

            kag.weaklyStop();

            const ok = renderTatie(kag, pm, { onStart: started, onComplete: finish });
            if (!ok) {
                nextOrder();
            }
        },
    };

    const registerTag = function (tagName, tagObject) {
        tyrano.plugin.kag.tag[tagName] = tagObject;
        TYRANO.kag.ftag.master_tag[tagName] = object(tagObject);
        TYRANO.kag.ftag.master_tag[tagName].kag = TYRANO.kag;
    };

    window.TyranoTatie = {
        render: renderTatie,
        updateCss: updateExistingCharaCss,
        settings: getSettings,
    };

    registerTag("tatie", tatieTag);
}());

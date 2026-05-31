'use strict';
export class plugin_setting {

    constructor(TB) {
        this.TB = TB;
        this.name = TB.$.s("Tatie: 立ち絵表示");
        this.plugin_text = TB.$.s("正規化済み立ち絵を、キャラクター / 立ち絵セット / 差分 / 表示位置で表示・切替できるコンポーネントを追加します。");
        this.plugin_img = "";
    }

    triggerInstall() {
    }

    defineBuilderTunerParam(TB, positionList) {
        const $tb = TB.$;

        Builder.Param.TatieVariantPreview = Builder.Param.Base.extend({
            defaults: {},
            initialize: function () {
            },
            createHtml: function () {
                const param = this;
                const component = param.get("component");
                const pm = component.data.pm || {};
                const jRoot = $("<div class='tatie-variant-param-preview'></div>").css({
                    width: "100%",
                    "box-sizing": "border-box",
                });
                const jFrame = $("<div></div>").css({
                    width: "210px",
                    height: "240px",
                    "max-width": "100%",
                    border: "1px solid #c9c9c9",
                    "background-color": "#f7f7f7",
                    "background-image": "linear-gradient(45deg,#e6e6e6 25%,transparent 25%),linear-gradient(-45deg,#e6e6e6 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e6e6e6 75%),linear-gradient(-45deg,transparent 75%,#e6e6e6 75%)",
                    "background-size": "16px 16px",
                    "background-position": "0 0,0 8px,8px -8px,-8px 0px",
                    display: "flex",
                    "align-items": "center",
                    "justify-content": "center",
                    overflow: "hidden",
                });
                const jImg = $("<img alt='' />").css({
                    display: "block",
                    "max-width": "100%",
                    "max-height": "100%",
                    "object-fit": "contain",
                });
                const jMeta = $("<div></div>").css({
                    "font-size": "11px",
                    color: "#666",
                    "line-height": "1.35",
                    "margin-top": "5px",
                    "word-break": "break-all",
                });

                const render = function () {
                    let settings;
                    try {
                        settings = loadSettings();
                    } catch (e) {
                        jFrame.empty().append($("<span></span>").text("settings.js を読めません").css({
                            color: "#b00020",
                            "font-size": "12px",
                        }));
                        jMeta.text(e.message || "");
                        return;
                    }

                    const name = pm.name || settings.defaultCharacter || "";
                    const appearanceKey = pm.appearance || "";
                    const variantKey = pm.variant || "";
                    const character = settings.characters && settings.characters[name];
                    const resolvedAppearanceKey = character ? getAppearanceKey(character, appearanceKey) : appearanceKey;
                    const variant = getVariant(settings, name, resolvedAppearanceKey, variantKey);
                    if (!variant || !variant.storage) {
                        jFrame.empty().append($("<span></span>").text("画像なし").css({
                            color: "#777",
                            "font-size": "12px",
                        }));
                        jMeta.text(name + " / " + (resolvedAppearanceKey || "-") + " / " + (variantKey || "-"));
                        return;
                    }

                    const frame = ensureFrame(variant);
                    const storage = cleanStoragePath(variant.storage);
                    const imagePath = fgImageSrc(storage, variant);
                    jImg.off("error").on("error", function () {
                        jFrame.empty().append($("<span></span>").text("画像を読めません").css({
                            color: "#b00020",
                            "font-size": "12px",
                        }));
                    });
                    jImg.attr("src", imagePath);
                    jImg.css("transform", pm.reflect === "true" ? "scaleX(-1)" : "");
                    jFrame.empty().append(jImg);
                    jMeta.text((resolvedAppearanceKey || "-") + " / " + storage + " / " + frame.width + "x" + frame.height);
                };

                render();
                jRoot.append(jFrame, jMeta);
                this.j_view = jRoot;
                return jRoot;
            },
            setEvents: function () {
            },
        });

        Builder.Param.TatieCharacterManager = Builder.Param.Base.extend({
            defaults: {},
            initialize: function () {
            },
            createHtml: function () {
                const param = this;
                const component = param.get("component");
                const jRoot = $("<div></div>");
                const jButton = $("<input type='button' class='btn btn-default' value='" + $tb.s("キャラを追加する") + "' />");

                jButton.on("click", function () {
                    openCharacterAddDialog(component);
                });

                jRoot.append(jButton);
                this.j_view = jRoot;
                return jRoot;
            },
            setEvents: function () {
            },
        });

        Builder.Param.TatieTuner = Builder.Param.Base.extend({
            defaults: {},
            initialize: function () {
            },
            createHtml: function () {
                const param = this;
                const component = param.get("component");
                const jRoot = $("<div></div>");
                const jButton = $("<input type='button' class='btn btn-default' value='" + $tb.s("表示を調整する") + "' />");

                jButton.on("click", function () {
                    openTuner(component);
                });

                jRoot.append(jButton);
                this.j_view = jRoot;
                return jRoot;
            },
            setEvents: function () {
            },
        });

        const settingsPath = function () {
            return app.getProjectPath() + "data/others/plugin/tatie/settings.js";
        };

        const loadSettings = function () {
            const path = settingsPath();
            if (!app.io.exists(path)) {
                throw new Error("settings.js が見つかりません");
            }
            const source = app.io.readFile(path);
            const match = source.match(/window\.TYRANO_TATIE_SETTINGS\s*=\s*([\s\S]*?);\s*$/);
            if (!match) {
                throw new Error("settings.js の形式を読み取れません");
            }

            try {
                return JSON.parse(match[1]);
            } catch (e) {
                const localWindow = {};
                return Function("window", source + "\nreturn window.TYRANO_TATIE_SETTINGS;")(localWindow);
            }
        };

        const saveSettings = function (settings) {
            settings.schemaVersion = 2;
            Object.keys(settings.characters || {}).forEach(function (name) {
                const character = settings.characters[name];
                ensureAppearances(character);
                if (character && character.variants) {
                    delete character.variants;
                }
            });
            const body = "window.TYRANO_TATIE_SETTINGS = " + JSON.stringify(settings, null, 4) + ";\n";
            app.io.writeFile(settingsPath(), body);
        };

        const defaultAppearanceKey = "default";

        const normalizeAppearanceKey = function (key) {
            return String(key || "")
                .replace(/[^\w]+/g, "_")
                .replace(/^_+|_+$/g, "") || defaultAppearanceKey;
        };

        const getFirstVariant = function (variants) {
            const keys = Object.keys(variants || {});
            return keys.length ? variants[keys[0]] : null;
        };

        const inferCharacterFolder = function (character, fallbackFolder) {
            if (!character) {
                return cleanStoragePath(fallbackFolder || "");
            }
            if (character.folder) {
                return cleanStoragePath(character.folder);
            }
            const appearances = character.appearances || {};
            const appearanceKeys = Object.keys(appearances);
            for (let i = 0; i < appearanceKeys.length; i += 1) {
                if (appearances[appearanceKeys[i]] && appearances[appearanceKeys[i]].folder) {
                    return cleanStoragePath(appearances[appearanceKeys[i]].folder);
                }
            }
            const firstLegacyVariant = getFirstVariant(character.variants || {});
            if (firstLegacyVariant && firstLegacyVariant.storage) {
                return getFolderFromStorage(firstLegacyVariant.storage);
            }
            return cleanStoragePath(fallbackFolder || "");
        };

        const ensureAppearances = function (character, fallbackFolder) {
            if (!character) {
                return {};
            }
            const baseFolder = inferCharacterFolder(character, fallbackFolder);
            if (!character.appearances) {
                const appearanceKey = character.defaultAppearance || defaultAppearanceKey;
                character.appearances = {};
                character.appearances[appearanceKey] = {
                    label: "標準",
                    folder: baseFolder,
                    variants: character.variants || {},
                };
            }
            if (!character.defaultAppearance) {
                character.defaultAppearance = Object.keys(character.appearances)[0] || defaultAppearanceKey;
            }
            Object.keys(character.appearances).forEach(function (key) {
                const appearance = character.appearances[key] || (character.appearances[key] = {});
                appearance.label = appearance.label || (key === defaultAppearanceKey ? "標準" : key);
                appearance.folder = cleanStoragePath(appearance.folder || (key === character.defaultAppearance ? baseFolder : (baseFolder ? baseFolder + "/" + key : key)));
                appearance.variants = appearance.variants || {};
            });
            return character.appearances;
        };

        const getAppearanceKey = function (character, requestedKey) {
            const appearances = ensureAppearances(character);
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
            const appearances = ensureAppearances(character);
            return appearances[getAppearanceKey(character, requestedKey)] || null;
        };

        const ensureAppearance = function (character, appearanceKey, folder, label) {
            const appearances = ensureAppearances(character, folder);
            const key = normalizeAppearanceKey(appearanceKey);
            if (!appearances[key]) {
                const baseFolder = inferCharacterFolder(character, folder);
                appearances[key] = {
                    label: label || key,
                    folder: cleanStoragePath(folder || (key === character.defaultAppearance ? baseFolder : (baseFolder ? baseFolder + "/" + key : key))),
                    variants: {},
                };
            }
            appearances[key].label = label || appearances[key].label || key;
            appearances[key].folder = cleanStoragePath(folder || appearances[key].folder || key);
            appearances[key].variants = appearances[key].variants || {};
            if (!character.defaultAppearance) {
                character.defaultAppearance = key;
            }
            return appearances[key];
        };

        const getVariantMap = function (settings, name, appearanceKey) {
            const character = settings.characters && settings.characters[name];
            if (!character) {
                return {};
            }
            const appearance = getAppearance(character, appearanceKey);
            return appearance && appearance.variants ? appearance.variants : {};
        };

        const getVariant = function (settings, name, appearanceKey, variantKey) {
            if (arguments.length === 3) {
                variantKey = appearanceKey;
                appearanceKey = "";
            }
            const variants = getVariantMap(settings, name, appearanceKey);
            if (!variants) {
                return null;
            }
            return variants[variantKey] || null;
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
            });
            if (!variant.frame.width) {
                variant.frame.width = 632;
            }
            if (!variant.frame.height) {
                variant.frame.height = 843;
            }
            return variant.frame;
        };

        const resolvePosition = function (frame, positionKey) {
            return frame.positions[positionKey] || frame.positions.center || { left: 0, top: 0 };
        };

        const numberOr = function (value, fallback) {
            const parsed = parseFloat(value);
            return Number.isFinite(parsed) ? parsed : fallback;
        };

        const cleanStoragePath = function (storage) {
            if (Array.isArray(storage)) {
                storage = storage[0] || "";
            }
            if (storage && typeof storage === "object") {
                storage = storage.storage || storage.path || storage.file_path || storage.filePath || storage.name || "";
            }
            return String(storage || "")
                .replace(/\\/g, "/")
                .replace(/^.*?data\/fgimage\//, "")
                .replace(/^fgimage\//, "")
                .replace(/^\/+/, "");
        };

        const imageCacheKeys = {};

        const touchImageCache = function (storage) {
            const cleanStorage = cleanStoragePath(storage);
            if (!cleanStorage) {
                return "";
            }
            imageCacheKeys[cleanStorage] = String(Date.now());
            return imageCacheKeys[cleanStorage];
        };

        const touchSettingsVariantsForStorage = function (settings, storage, cacheKey) {
            const cleanStorage = cleanStoragePath(storage);
            if (!settings || !settings.characters || !cleanStorage || !cacheKey) {
                return;
            }
            Object.keys(settings.characters).forEach(function (characterName) {
                const character = settings.characters[characterName];
                const appearances = ensureAppearances(character);
                Object.keys(appearances).forEach(function (appearanceKey) {
                    const variants = appearances[appearanceKey] && appearances[appearanceKey].variants ? appearances[appearanceKey].variants : {};
                    Object.keys(variants).forEach(function (key) {
                        if (cleanStoragePath(variants[key].storage) === cleanStorage) {
                            variants[key].cacheKey = cacheKey;
                        }
                    });
                });
            });
        };

        const imageCacheKey = function (storage, variant) {
            const cleanStorage = cleanStoragePath(storage);
            return imageCacheKeys[cleanStorage] || (variant && variant.cacheKey) || "";
        };

        const appendCacheKey = function (url, key) {
            if (!key) {
                return url;
            }
            return url + (String(url).indexOf("?") === -1 ? "?" : "&") + "_tatie_cache=" + encodeURIComponent(key);
        };

        const fgImageSrc = function (storage, variant) {
            const cleanStorage = cleanStoragePath(storage);
            return appendCacheKey(app.getProjectPath() + "data/fgimage/" + cleanStorage, imageCacheKey(cleanStorage, variant) || String(Date.now()));
        };

        const variantKeyFromStorage = function (storage) {
            const fileName = cleanStoragePath(storage).split("/").pop() || "variant";
            const baseName = fileName.replace(/\.[^.]+$/, "");
            const key = baseName
                .replace(/[^\w]+/g, "_")
                .replace(/^_+|_+$/g, "");
            return key || "variant";
        };

        const uniqueVariantKey = function (variants, preferredKey) {
            let key = preferredKey || "variant";
            let index = 2;
            while (variants[key]) {
                key = preferredKey + "_" + index;
                index += 1;
            }
            return key;
        };

        const normalizeVariantKey = function (key) {
            return String(key || "")
                .replace(/[^\w]+/g, "_")
                .replace(/^_+|_+$/g, "");
        };

        const sanitizeFileBase = function (baseName) {
            const name = String(baseName || "")
                .replace(/\.[^.]+$/, "")
                .replace(/[\\/:*?"<>|]+/g, "_")
                .replace(/\s+/g, "_")
                .replace(/^_+|_+$/g, "");
            return name || "variant";
        };

        const makeImageFileName = function (baseName, originalName) {
            const extension = ($.getExt(originalName || "") || "png").toLowerCase();
            return sanitizeFileBase(baseName) + "." + extension;
        };

        const isSupportedImageFile = function (fileName) {
            const extension = ($.getExt(fileName || "") || "").toLowerCase();
            return ["png", "jpg", "jpeg", "gif", "webp"].indexOf(extension) !== -1;
        };

        const cloneFrame = function (frame) {
            const source = frame || {};
            const positions = {};
            ["left", "center", "right"].forEach(function (key) {
                const position = source.positions && source.positions[key] ? source.positions[key] : { left: 0, top: 0 };
                positions[key] = {
                    left: Math.round(numberOr(position.left, 0)),
                    top: Math.round(numberOr(position.top, 0)),
                };
            });
            return {
                width: Math.round(numberOr(source.width, 632)),
                height: Math.round(numberOr(source.height, 843)),
                positions: positions,
            };
        };

        const getImageInfo = function (storage) {
            return new Promise(function (resolve) {
                const cleanStorage = cleanStoragePath(storage);
                if (!cleanStorage) {
                    resolve(null);
                    return;
                }

                const image = new Image();
                image.onload = function () {
                    const width = image.naturalWidth || image.width;
                    const height = image.naturalHeight || image.height;
                    if (!width || !height) {
                        resolve(null);
                        return;
                    }

                    try {
                        const canvas = document.createElement("canvas");
                        canvas.width = width;
                        canvas.height = height;
                        const context = canvas.getContext("2d");
                        context.drawImage(image, 0, 0);
                        const pixels = context.getImageData(0, 0, width, height).data;
                        let minX = width;
                        let minY = height;
                        let maxX = -1;
                        let maxY = -1;

                        for (let y = 0; y < height; y += 1) {
                            for (let x = 0; x < width; x += 1) {
                                if (pixels[((y * width + x) * 4) + 3] === 0) {
                                    continue;
                                }
                                minX = Math.min(minX, x);
                                minY = Math.min(minY, y);
                                maxX = Math.max(maxX, x);
                                maxY = Math.max(maxY, y);
                            }
                        }

                        if (maxX < 0 || maxY < 0) {
                            resolve({ width: width, height: height, bbox: null });
                            return;
                        }

                        resolve({
                            width: width,
                            height: height,
                            bbox: {
                                left: minX,
                                top: minY,
                                right: maxX + 1,
                                bottom: maxY + 1,
                                width: maxX - minX + 1,
                                height: maxY - minY + 1,
                                centerX: (minX + maxX + 1) / 2,
                                centerY: (minY + maxY + 1) / 2,
                            },
                        });
                    } catch (e) {
                        resolve(null);
                    }
                };
                image.onerror = function () {
                    resolve(null);
                };
                image.src = appendCacheKey(app.getProjectPath() + "data/fgimage/" + cleanStorage, imageCacheKey(cleanStorage) || String(Date.now()));
            });
        };

        const getFolderFromStorage = function (storage) {
            const cleanStorage = cleanStoragePath(storage);
            const parts = cleanStorage.split("/");
            parts.pop();
            return parts.join("/");
        };

        const parseTagAttributes = function (line) {
            const attrs = {};
            String(line || "").replace(/([A-Za-z0-9_]+)="([^"]*)"/g, function (all, key, value) {
                attrs[key] = value;
                return all;
            });
            return attrs;
        };

        const getProjectCharacters = function () {
            const map = {};
            const result = [];
            const add = function (name, storage) {
                if (!name || map[name]) {
                    return;
                }
                const cleanStorage = cleanStoragePath(storage);
                map[name] = true;
                result.push({
                    name: name,
                    storage: cleanStorage,
                    folder: getFolderFromStorage(cleanStorage),
                });
            };

            try {
                const source = app.io.readFile(app.getProjectPath() + "data/scenario/system/chara_define.ks");
                source.split(/\r?\n/).forEach(function (line) {
                    if (line.indexOf("[chara_new") === -1) {
                        return;
                    }
                    const attrs = parseTagAttributes(line);
                    add(attrs.name || attrs.jname, attrs.storage);
                });
            } catch (e) {
            }

            try {
                const mapChara = app.config.project_config.map_chara || {};
                Object.keys(mapChara).forEach(function (name) {
                    if (map[name]) {
                        return;
                    }
                    const folder = "chara/" + mapChara[name];
                    let storage = "";
                    const dir = app.getDataPath() + "fgimage/" + folder + "/";
                    const items = app.io.exists(dir) ? (app.io.getItems(dir) || []) : [];
                    for (let i = 0; i < items.length; i += 1) {
                        if (items[i].type !== "directory" && isSupportedImageFile(items[i].item)) {
                            storage = folder + "/" + items[i].item;
                            break;
                        }
                    }
                    add(name, storage);
                });
            } catch (e) {
            }

            return result;
        };

        const getReferenceVariant = function (settings) {
            const characters = settings.characters || {};
            const reference = settings.frameReference || {};
            const referenceName = reference.character && characters[reference.character]
                ? reference.character
                : (settings.defaultCharacter || Object.keys(characters)[0] || "");
            const referenceCharacter = characters[referenceName];
            const referenceAppearanceKey = getAppearanceKey(referenceCharacter, reference.appearance);
            const referenceAppearance = referenceCharacter ? getAppearance(referenceCharacter, referenceAppearanceKey) : null;
            const variants = referenceAppearance && referenceAppearance.variants ? referenceAppearance.variants : {};
            const preferredKeys = [reference.variant, "normal", "default", Object.keys(variants)[0]];
            for (let i = 0; i < preferredKeys.length; i += 1) {
                const key = preferredKeys[i];
                if (key && variants[key]) {
                    return variants[key];
                }
            }
            return null;
        };

        const buildInitialFrameFromReference = function (referenceVariant, newStorage, fallbackFrame) {
            const fallback = cloneFrame(fallbackFrame || (referenceVariant ? ensureFrame(referenceVariant) : null));
            if (!referenceVariant || !referenceVariant.storage) {
                return Promise.resolve(fallback);
            }

            return Promise.all([
                getImageInfo(referenceVariant.storage),
                getImageInfo(newStorage),
            ]).then(function (results) {
                const baseInfo = results[0];
                const newInfo = results[1];
                if (!baseInfo || !newInfo || !baseInfo.bbox || !newInfo.bbox) {
                    return fallback;
                }

                const baseFrame = ensureFrame(referenceVariant);
                const baseScaleX = numberOr(baseFrame.width, fallback.width) / baseInfo.width;
                const baseScaleY = numberOr(baseFrame.height, fallback.height) / baseInfo.height;
                const baseBodyWidth = baseInfo.bbox.width * baseScaleX;
                const baseBodyHeight = baseInfo.bbox.height * baseScaleY;
                const scaleByHeight = baseBodyHeight / newInfo.bbox.height;
                const scaleByWidth = baseBodyWidth / newInfo.bbox.width;
                let scale = scaleByHeight;

                if (Number.isFinite(scaleByHeight) && Number.isFinite(scaleByWidth)) {
                    scale = (scaleByHeight * 0.75) + (scaleByWidth * 0.25);
                } else if (Number.isFinite(scaleByWidth)) {
                    scale = scaleByWidth;
                }

                if (!Number.isFinite(scale) || scale <= 0) {
                    return fallback;
                }

                const frame = {
                    width: Math.round(newInfo.width * scale),
                    height: Math.round(newInfo.height * scale),
                    positions: {},
                };

                positionList.forEach(function (item) {
                    const basePosition = baseFrame.positions[item.val] || baseFrame.positions.center || { left: 0, top: 0 };
                    const baseCenterX = numberOr(basePosition.left, 0) + (baseInfo.bbox.centerX * baseScaleX);
                    const baseBottomY = numberOr(basePosition.top, 0) + (baseInfo.bbox.bottom * baseScaleY);
                    frame.positions[item.val] = {
                        left: Math.round(baseCenterX - (newInfo.bbox.centerX * scale)),
                        top: Math.round(baseBottomY - (newInfo.bbox.bottom * scale)),
                    };
                });

                return frame;
            }).catch(function () {
                return fallback;
            });
        };

        const writeImportedFile = function (file, targetPath, onError) {
            return new Promise(function (resolve) {
                const fail = function (message) {
                    if (onError) {
                        onError(message);
                    }
                    resolve(false);
                };

                if (file.path) {
                    try {
                        app.io.copy(file.path, targetPath);
                        resolve(true);
                    } catch (e) {
                        fail("ファイルコピーに失敗しました: " + e.message);
                    }
                    return;
                }

                try {
                    const reader = new FileReader();
                    reader.onload = function () {
                        try {
                            const fs = require("fs");
                            const BufferClass = typeof Buffer !== "undefined" ? Buffer : require("buffer").Buffer;
                            const bytes = new Uint8Array(reader.result);
                            fs.writeFileSync(targetPath, BufferClass.from(bytes));
                            resolve(true);
                        } catch (e) {
                            fail("ファイル保存に失敗しました: " + e.message);
                        }
                    };
                    reader.onerror = function () {
                        fail("ファイルを読み込めませんでした");
                    };
                    reader.readAsArrayBuffer(file);
                } catch (e) {
                    fail("ファイル読み込みを開始できません: " + e.message);
                }
            });
        };

        const copyText = function (text) {
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text);
                    return true;
                }
            } catch (e) {
            }

            try {
                require("electron").clipboard.writeText(text);
                return true;
            } catch (e) {
                return false;
            }
        };

        const installStyle = function () {
            let jStyle = $("#tatie_builder_tuner_style");
            if (!jStyle.get(0)) {
                jStyle = $("<style id='tatie_builder_tuner_style'></style>");
                $("head").append(jStyle);
            }

            jStyle.text([
                ".tatie-builder-backdrop{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1030;background:rgba(0,0,0,.34);overflow:auto;padding:52px 24px 32px}",
                ".tatie-builder-window{position:relative;width:max-content;min-width:640px;background:#2f3338;color:#f4f6f7;box-shadow:0 20px 48px rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.18)}",
                ".tatie-builder-title{height:34px;line-height:34px;padding:0 14px;background:#5b5a50;color:#fff;font-weight:700}",
                ".tatie-builder-close{position:absolute;right:10px;top:6px;border:0;background:transparent;color:#fff;font-size:22px;line-height:22px;cursor:pointer}",
                ".tatie-builder-stage{position:relative;overflow:hidden;background:#111}",
                ".tatie-builder-stage-bg{position:absolute;left:0;top:0;width:100%;height:100%;z-index:1}",
                ".tatie-builder-grid{position:absolute;left:0;top:0;right:0;bottom:0;z-index:2;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.13) 1px,transparent 1px);background-size:25% 25%}",
                ".tatie-builder-ghost-layer,.tatie-builder-position-layer{position:absolute;left:0;top:0;right:0;bottom:0;z-index:3;pointer-events:none}",
                ".tatie-builder-ghost,.tatie-builder-position-preview{position:absolute;box-sizing:border-box;pointer-events:none}",
                ".tatie-builder-ghost img,.tatie-builder-position-preview img{display:block;width:100%;height:100%}",
                ".tatie-builder-position-preview{border:1px solid rgba(255,255,255,.45)}",
                ".tatie-builder-position-label{position:absolute;left:4px;top:4px;padding:2px 5px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;line-height:1}",
                ".tatie-builder-chara{position:absolute;z-index:4;cursor:move;border:1px dashed rgba(255,255,255,.65);box-sizing:border-box}",
                ".tatie-builder-chara img{display:block;width:100%;height:100%;pointer-events:none}",
                ".tatie-builder-panel{position:absolute;top:42px;width:314px;z-index:6;padding:12px;background:rgba(18,22,26,.93);color:#f4f6f7;font-size:12px;line-height:1.35;box-sizing:border-box;border:1px solid rgba(255,255,255,.22)}",
                ".tatie-builder-edit-panel{left:10px}",
                ".tatie-builder-compare-panel{right:10px}",
                ".tatie-builder-panel-toggle{position:absolute;top:8px;z-index:7;height:26px;border:1px solid rgba(255,255,255,.28);background:rgba(18,22,26,.88);color:#f4f6f7;border-radius:4px;padding:0 10px;cursor:pointer}",
                ".tatie-builder-panel-toggle:hover{background:rgba(38,50,59,.94)}",
                ".tatie-builder-panel-toggle-left{left:10px}",
                ".tatie-builder-panel-toggle-right{right:10px}",
                ".tatie-builder-panel *{box-sizing:border-box}",
                ".tatie-builder-panel-title{font-size:14px;font-weight:700;margin:0 0 10px}",
                ".tatie-builder-row{display:grid;grid-template-columns:74px 1fr;gap:8px;align-items:center;margin:6px 0}",
                ".tatie-builder-panel label{margin:0;color:#d9e2e9;font-weight:400}",
                ".tatie-builder-panel select,.tatie-builder-panel input[type=text],.tatie-builder-panel input[type=number]{width:100%;height:26px;border:1px solid rgba(255,255,255,.24);background:#101418;color:#f4f6f7;padding:2px 6px;border-radius:3px}",
                ".tatie-builder-panel input[type=number]{text-align:right}",
                ".tatie-builder-range-control{display:grid;grid-template-columns:1fr 64px;gap:6px;align-items:center}",
                ".tatie-builder-range-control input[type=range]{width:100%}",
                ".tatie-builder-grid-inputs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}",
                ".tatie-builder-checkrow{display:block;margin-top:8px;color:#d9e2e9}",
                ".tatie-builder-wide-action{width:100%;height:28px;margin-top:8px;border:1px solid rgba(255,255,255,.26);background:#26323b;color:#f4f6f7;border-radius:4px;cursor:pointer}",
                ".tatie-builder-wide-action:hover{background:#334551}",
                ".tatie-builder-actions{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;margin-top:10px}",
                ".tatie-builder-actions button{height:28px;border:1px solid rgba(255,255,255,.26);background:#26323b;color:#f4f6f7;border-radius:4px;cursor:pointer}",
                ".tatie-builder-actions button:hover{background:#334551}",
                ".tatie-builder-status{min-height:18px;margin-top:8px;color:#b7f7cc;word-break:break-word}",
                ".tatie-builder-note{margin-top:8px;color:#a9bac7}",
                ".tatie-import-backdrop{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1060;background:rgba(0,0,0,.22);display:flex;align-items:flex-start;justify-content:center;padding-top:54px}",
                ".tatie-import-window{width:650px;background:#fff;color:#333;border:1px solid #aaa;box-shadow:0 10px 36px rgba(0,0,0,.35)}",
                ".tatie-import-title{height:34px;line-height:34px;padding:0 12px;background:#5b5a50;color:#fff;font-weight:700;position:relative}",
                ".tatie-import-close{position:absolute;right:10px;top:5px;border:0;background:transparent;color:#fff;font-size:22px;line-height:22px;cursor:pointer}",
                ".tatie-import-body{padding:12px}",
                ".tatie-import-path{font-size:12px;color:#555;margin-bottom:8px}",
                ".tatie-import-drop{border:2px dashed #4aa3ff;background:#f6fbff;text-align:center;padding:18px 10px;color:#2d6f9f;margin-bottom:10px}",
                ".tatie-import-drop.active{background:#e6f2ff}",
                ".tatie-import-main{display:grid;grid-template-columns:220px 1fr;gap:12px}",
                ".tatie-import-list{width:100%;height:218px}",
                ".tatie-import-preview{height:218px;display:flex;align-items:center;justify-content:center;background:#f7f7f7;border:1px solid #ddd}",
                ".tatie-import-preview img{max-width:100%;max-height:100%}",
                ".tatie-import-actions{display:flex;gap:8px;margin-top:8px}",
                ".tatie-import-actions button{min-width:88px;height:28px}",
            ].join("\n"));
        };

        const openCharacterAddDialog = function (component) {
            let settings;
            try {
                settings = loadSettings();
            } catch (e) {
                $.alert(e.message);
                return;
            }

            installStyle();
            $(".tatie-import-backdrop").remove();

            settings.characters = settings.characters || {};
            const projectCharacters = getProjectCharacters();
            if (!projectCharacters.length) {
                $.alert("chara_define.ks からキャラクターを取得できませんでした");
                return;
            }

            const pm = component.data.pm || {};
            const currentName = pm.name || settings.defaultCharacter || projectCharacters[0].name;
            let selectedCharacter = projectCharacters.filter(function (item) {
                return item.name === currentName;
            })[0] || projectCharacters[0];
            let pendingFile = null;
            let pendingObjectUrl = "";

            const jOverlay = $("<div class='tatie-import-backdrop'></div>").css({
                position: "fixed",
                left: 0,
                top: 0,
                right: 0,
                bottom: 0,
                zIndex: 1000000,
                background: "rgba(0,0,0,.22)",
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "center",
                paddingTop: "54px",
            });
            const jWindow = $("<div class='tatie-import-window'></div>").css({
                width: "720px",
                background: "#fff",
                color: "#333",
                border: "1px solid #aaa",
                boxShadow: "0 10px 36px rgba(0,0,0,.35)",
            });
            const jTitle = $("<div class='tatie-import-title'></div>").text("キャラクターと初期差分を追加").css({
                height: "34px",
                lineHeight: "34px",
                padding: "0 12px",
                background: "#5b5a50",
                color: "#fff",
                fontWeight: 700,
                position: "relative",
            });
            const jClose = $("<button type='button' class='tatie-import-close'>×</button>").css({
                position: "absolute",
                right: "10px",
                top: "5px",
                border: 0,
                background: "transparent",
                color: "#fff",
                fontSize: "22px",
                lineHeight: "22px",
                cursor: "pointer",
            });
            const jBody = $("<div class='tatie-import-body'></div>").css({ padding: "12px" });
            const jCharacter = $("<select></select>").css({ width: "100%", height: "28px" });
            const jAppearance = $("<select></select>").css({ width: "100%", height: "28px" });
            const jAddAppearance = $("<button type='button'></button>").text("セット追加").css({
                width: "84px",
                height: "28px",
                marginLeft: "6px",
            });
            const jDeleteAppearance = $("<button type='button'></button>").text("セット削除").css({
                width: "84px",
                height: "28px",
            });
            const jAppearanceControl = $("<div></div>").css({
                display: "grid",
                gridTemplateColumns: "1fr 90px 90px",
                gap: "6px",
            }).append(jAppearance, jAddAppearance, jDeleteAppearance);
            const jVariantKey = $("<input type='text'>").css({ width: "100%", height: "28px" });
            const jSaveName = $("<input type='text'>").css({ width: "100%", height: "28px" });
            const jPath = $("<div class='tatie-import-path'></div>").css({
                fontSize: "12px",
                color: "#555",
                margin: "8px 0",
            });
            const jDrop = $("<div class='tatie-import-drop'></div>").css({
                border: "2px dashed #4aa3ff",
                background: "#f6fbff",
                textAlign: "center",
                padding: "18px 10px",
                color: "#2d6f9f",
                marginBottom: "10px",
            });
            const jFileInput = $("<input type='file' accept='.png,.jpg,.jpeg,.gif,.webp'>");
            const jList = $("<select class='tatie-import-list' size='14'></select>").css({
                width: "100%",
                height: "232px",
            });
            const jPreview = $("<div class='tatie-import-preview'></div>").css({
                height: "232px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "#f7f7f7",
                border: "1px solid #ddd",
            });
            const jPreviewImage = $("<img>").css({
                maxWidth: "100%",
                maxHeight: "100%",
            });
            const jStatus = $("<div></div>").css({
                minHeight: "18px",
                marginTop: "8px",
                fontSize: "12px",
                color: "#277a37",
            });
            const jAdd = $("<button type='button'></button>").text("追加して調整");
            const jRefresh = $("<button type='button'></button>").text("更新");
            const jCancel = $("<button type='button'></button>").text("閉じる");

            const setDialogStatus = function (message, isError) {
                jStatus.text(message);
                jStatus.css("color", isError ? "#b00020" : "#277a37");
            };
            const baseCharacterFolder = function () {
                return selectedCharacter.folder || getFolderFromStorage(selectedCharacter.storage) || "";
            };
            const appearanceFolderForKey = function (appearanceKey) {
                const baseFolder = baseCharacterFolder();
                return appearanceKey === defaultAppearanceKey ? baseFolder : (baseFolder ? baseFolder + "/" + appearanceKey : appearanceKey);
            };
            const selectedAppearanceKey = function () {
                return normalizeAppearanceKey(jAppearance.val() || defaultAppearanceKey);
            };
            const existingSettingsCharacter = function () {
                return settings.characters[selectedCharacter.name] || null;
            };
            const ensureSettingsCharacter = function () {
                const character = settings.characters[selectedCharacter.name] || (settings.characters[selectedCharacter.name] = {
                    defaultAppearance: defaultAppearanceKey,
                    appearances: {},
                });
                ensureAppearances(character, baseCharacterFolder());
                return character;
            };
            const exactSelectedAppearance = function () {
                const character = existingSettingsCharacter();
                if (!character) {
                    return null;
                }
                ensureAppearances(character, selectedCharacter.folder);
                return character.appearances && character.appearances[selectedAppearanceKey()] ? character.appearances[selectedAppearanceKey()] : null;
            };
            const exactSelectedVariants = function () {
                const appearance = exactSelectedAppearance();
                return appearance && appearance.variants ? appearance.variants : {};
            };
            const selectedFolder = function () {
                const appearanceKey = selectedAppearanceKey();
                const appearance = exactSelectedAppearance();
                if (appearance && appearance.folder) {
                    return cleanStoragePath(appearance.folder);
                }
                return appearanceFolderForKey(appearanceKey);
            };
            const targetDir = function () {
                const folder = selectedFolder();
                return app.getDataPath() + "fgimage/" + (folder ? folder + "/" : "");
            };
            const close = function () {
                if (pendingObjectUrl) {
                    try {
                        if (typeof URL !== "undefined" && URL.revokeObjectURL) {
                            URL.revokeObjectURL(pendingObjectUrl);
                        }
                    } catch (e) {
                    }
                }
                jOverlay.remove();
            };
            const setPreviewSrc = function (src) {
                jPreviewImage.attr("src", src || "");
            };
            const setPendingFile = function (file) {
                pendingFile = file;
                if (pendingObjectUrl) {
                    try {
                        if (typeof URL !== "undefined" && URL.revokeObjectURL) {
                            URL.revokeObjectURL(pendingObjectUrl);
                        }
                    } catch (e) {
                    }
                    pendingObjectUrl = "";
                }
                if (!file) {
                    return;
                }
                const base = sanitizeFileBase(file.name);
                jSaveName.val(base);
                jVariantKey.val(uniqueVariantKey(exactSelectedVariants(), normalizeVariantKey(base)));
                if (file.path) {
                    setPreviewSrc(appendCacheKey(file.path, String(Date.now())));
                } else if (typeof URL !== "undefined" && URL.createObjectURL) {
                    pendingObjectUrl = URL.createObjectURL(file);
                    setPreviewSrc(pendingObjectUrl);
                }
                setDialogStatus("ドロップ画像を保存して追加します: " + file.name, false);
            };
            const refreshList = function () {
                const folder = selectedFolder();
                const dir = targetDir();
                const selected = jList.val();
                jPath.text("保存先: data/fgimage/" + (folder ? folder + "/" : ""));
                jList.empty();
                if (folder && !app.io.exists(dir)) {
                    app.io.mkdir(dir);
                }
                const items = app.io.exists(dir) ? (app.io.getItems(dir) || []) : [];
                items.forEach(function (item) {
                    if (item.type === "directory" || !isSupportedImageFile(item.item)) {
                        return;
                    }
                    jList.append($("<option></option>").val(item.item).text(item.item).attr("data-path", item.path || (dir + item.item)));
                });
                const selectedOption = jList.find("option").filter(function () {
                    return $(this).val() === selected;
                });
                if (selected && selectedOption.get(0)) {
                    selectedOption.prop("selected", true);
                } else {
                    jList.find("option:first").prop("selected", true);
                }
                jList.trigger("change");
            };
            const refreshAppearanceOptions = function (preferredKey) {
                const currentKey = normalizeAppearanceKey(preferredKey || jAppearance.val() || defaultAppearanceKey);
                const character = existingSettingsCharacter();
                let appearances = {};
                if (character) {
                    appearances = ensureAppearances(character, baseCharacterFolder());
                } else {
                    appearances[defaultAppearanceKey] = {
                        label: "標準",
                        folder: baseCharacterFolder(),
                        variants: {},
                    };
                }
                if (!Object.keys(appearances).length) {
                    appearances[defaultAppearanceKey] = {
                        label: "標準",
                        folder: baseCharacterFolder(),
                        variants: {},
                    };
                }

                jAppearance.empty();
                Object.keys(appearances).forEach(function (key) {
                    const appearance = appearances[key] || {};
                    const label = appearance.label || (key === defaultAppearanceKey ? "標準" : key);
                    jAppearance.append($("<option></option>").val(key).text(label + "  (" + key + ")"));
                });

                if (jAppearance.find("option[value='" + currentKey + "']").get(0)) {
                    jAppearance.val(currentKey);
                } else if (character && character.defaultAppearance && jAppearance.find("option[value='" + character.defaultAppearance + "']").get(0)) {
                    jAppearance.val(character.defaultAppearance);
                } else {
                    jAppearance.find("option:first").prop("selected", true);
                }
            };
            const selectCharacter = function () {
                selectedCharacter = projectCharacters.filter(function (item) {
                    return item.name === jCharacter.val();
                })[0] || projectCharacters[0];
                pendingFile = null;
                const existingCharacter = settings.characters[selectedCharacter.name];
                if (existingCharacter) {
                    ensureAppearances(existingCharacter, selectedCharacter.folder);
                }
                const defaultAppearance = existingCharacter && existingCharacter.defaultAppearance ? existingCharacter.defaultAppearance : defaultAppearanceKey;
                refreshAppearanceOptions(pm.appearance || defaultAppearance);
                const existingVariants = exactSelectedVariants();
                const defaultStorage = selectedCharacter.storage || "";
                const defaultKey = uniqueVariantKey(existingVariants, variantKeyFromStorage(defaultStorage || "normal.png"));
                jVariantKey.val(defaultKey);
                jSaveName.val(variantKeyFromStorage(defaultStorage || defaultKey));
                refreshList();
            };
            const selectAppearance = function () {
                pendingFile = null;
                const variants = exactSelectedVariants();
                const defaultStorage = selectedCharacter.storage || "";
                const defaultKey = uniqueVariantKey(variants, variantKeyFromStorage(defaultStorage || "normal.png"));
                jVariantKey.val(defaultKey);
                jSaveName.val(variantKeyFromStorage(defaultStorage || defaultKey));
                refreshList();
            };
            const addAppearance = function () {
                const suggestedKey = "new_set";
                const rawKey = window.prompt("追加する立ち絵セットキー（例: young, school, coat）", suggestedKey);
                if (rawKey === null) {
                    return;
                }
                const appearanceKey = normalizeAppearanceKey(rawKey);
                if (!appearanceKey) {
                    setDialogStatus("立ち絵セットキーを入力してください", true);
                    return;
                }

                const character = ensureSettingsCharacter();
                const hadAppearances = character.appearances && Object.keys(character.appearances).length > 0;
                if (character.appearances && character.appearances[appearanceKey]) {
                    refreshAppearanceOptions(appearanceKey);
                    selectAppearance();
                    setDialogStatus("既存の立ち絵セットを選択しました: " + appearanceKey, false);
                    return;
                }

                const rawLabel = window.prompt("立ち絵セットの表示名", appearanceKey);
                if (rawLabel === null) {
                    return;
                }
                const label = String(rawLabel || appearanceKey);
                ensureAppearance(character, appearanceKey, appearanceFolderForKey(appearanceKey), label);
                if (!hadAppearances) {
                    character.defaultAppearance = appearanceKey;
                }
                if (!settings.defaultCharacter) {
                    settings.defaultCharacter = selectedCharacter.name;
                }
                saveSettings(settings);
                refreshAppearanceOptions(appearanceKey);
                selectAppearance();
                setDialogStatus("立ち絵セットを追加しました: " + label + " (" + appearanceKey + ")", false);
            };
            const collectStoragesOutsideAppearance = function (characterName, appearanceKey) {
                const storages = {};
                Object.keys(settings.characters || {}).forEach(function (name) {
                    const character = settings.characters[name];
                    const appearances = ensureAppearances(character, name === selectedCharacter.name ? baseCharacterFolder() : "");
                    Object.keys(appearances).forEach(function (key) {
                        if (name === characterName && key === appearanceKey) {
                            return;
                        }
                        const variants = appearances[key] && appearances[key].variants ? appearances[key].variants : {};
                        Object.keys(variants).forEach(function (variantKey) {
                            const storage = cleanStoragePath(variants[variantKey].storage);
                            if (storage) {
                                storages[storage] = true;
                            }
                        });
                    });
                });
                return storages;
            };
            const deleteStorageFile = function (storage) {
                const cleanStorage = cleanStoragePath(storage);
                if (!cleanStorage) {
                    return false;
                }
                const fgRoot = app.getDataPath() + "fgimage/";
                const path = fgRoot + cleanStorage;
                try {
                    const fs = require("fs");
                    const pathUtil = require("path");
                    const resolvedRoot = fs.realpathSync(fgRoot);
                    const resolvedPath = fs.realpathSync(path);
                    const relative = pathUtil.relative(resolvedRoot, resolvedPath);
                    if (relative.indexOf("..") === 0 || pathUtil.isAbsolute(relative)) {
                        return false;
                    }
                    fs.unlinkSync(resolvedPath);
                    return true;
                } catch (e) {
                    return false;
                }
            };
            const removeFolderIfEmpty = function (folder) {
                const cleanFolder = cleanStoragePath(folder);
                if (!cleanFolder) {
                    return false;
                }
                if (cleanFolder === cleanStoragePath(baseCharacterFolder())) {
                    return false;
                }
                try {
                    const fs = require("fs");
                    const pathUtil = require("path");
                    const fgRoot = app.getDataPath() + "fgimage/";
                    const dir = fgRoot + cleanFolder;
                    const resolvedRoot = fs.realpathSync(fgRoot);
                    const resolvedDir = fs.existsSync(dir) ? fs.realpathSync(dir) : "";
                    const relative = resolvedDir ? pathUtil.relative(resolvedRoot, resolvedDir) : "";
                    if (!resolvedDir || relative.indexOf("..") === 0 || pathUtil.isAbsolute(relative)) {
                        return false;
                    }
                    if (fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
                        fs.rmdirSync(resolvedDir);
                        return true;
                    }
                } catch (e) {
                }
                return false;
            };
            const deleteAppearance = function () {
                const characterName = selectedCharacter.name;
                const character = existingSettingsCharacter();
                if (!character) {
                    setDialogStatus("削除できる立ち絵セットがありません", true);
                    return;
                }
                const appearances = ensureAppearances(character, baseCharacterFolder());
                const appearanceKeys = Object.keys(appearances);
                const appearanceKey = selectedAppearanceKey();
                const appearance = appearances[appearanceKey];
                if (!appearance) {
                    setDialogStatus("選択中の立ち絵セットが見つかりません: " + appearanceKey, true);
                    return;
                }
                if (appearanceKeys.length <= 1) {
                    setDialogStatus("最後の立ち絵セットは削除できません", true);
                    return;
                }

                const variants = appearance.variants || {};
                const variantCount = Object.keys(variants).length;
                const label = appearance.label || appearanceKey;
                if (!window.confirm("立ち絵セット「" + label + " (" + appearanceKey + ")」を削除します。\nvariants: " + variantCount + "\nこのセット専用の画像ファイルも削除します。よろしいですか？")) {
                    return;
                }

                const outsideStorages = collectStoragesOutsideAppearance(characterName, appearanceKey);
                const targetStorages = {};
                Object.keys(variants).forEach(function (key) {
                    const storage = cleanStoragePath(variants[key].storage);
                    if (storage && !outsideStorages[storage]) {
                        targetStorages[storage] = true;
                    }
                });

                let deletedFiles = 0;
                Object.keys(targetStorages).forEach(function (storage) {
                    if (deleteStorageFile(storage)) {
                        deletedFiles += 1;
                    }
                });

                delete appearances[appearanceKey];
                if (character.defaultAppearance === appearanceKey) {
                    character.defaultAppearance = Object.keys(appearances)[0] || defaultAppearanceKey;
                }
                if (component.data.pm && component.data.pm.name === characterName && component.data.pm.appearance === appearanceKey) {
                    component.data.pm.appearance = character.defaultAppearance;
                    component.data.pm.variant = "";
                }
                removeFolderIfEmpty(appearance.folder);
                saveSettings(settings);
                refreshAppearanceOptions(character.defaultAppearance);
                selectAppearance();
                setDialogStatus("立ち絵セットを削除しました: " + label + " / 画像 " + deletedFiles + " 件", false);
            };
            const selectedExistingStorage = function () {
                const fileName = jList.val();
                const folder = selectedFolder();
                return fileName ? (folder ? folder + "/" : "") + fileName : "";
            };
            const getStorageForAdd = function () {
                if (!pendingFile) {
                    return Promise.resolve(selectedExistingStorage());
                }
                const folder = selectedFolder();
                const fileName = makeImageFileName(jSaveName.val() || pendingFile.name, pendingFile.name);
                const dir = targetDir();
                const storage = (folder ? folder + "/" : "") + fileName;
                const path = dir + fileName;
                if (!app.io.exists(dir)) {
                    app.io.mkdir(dir);
                }
                if (app.io.exists(path) && !window.confirm("「" + fileName + "」は既に存在します。上書きしますか？")) {
                    return Promise.resolve("");
                }
                setDialogStatus("画像を保存中: " + fileName, false);
                return writeImportedFile(pendingFile, path, function (message) {
                    setDialogStatus(message, true);
                }).then(function (saved) {
                    if (saved) {
                        touchSettingsVariantsForStorage(settings, storage, touchImageCache(storage));
                    }
                    return saved ? storage : "";
                });
            };
            const addSelectedCharacter = function () {
                const characterName = selectedCharacter.name;
                const rawKey = jVariantKey.val() || "normal";
                let key = normalizeVariantKey(rawKey);
                if (!key) {
                    setDialogStatus("variantキーを入力してください", true);
                    return;
                }

                getStorageForAdd().then(function (storage) {
                    const cleanStorage = cleanStoragePath(storage);
                    if (!cleanStorage) {
                        setDialogStatus("追加する画像を選択、またはドロップしてください", true);
                        return;
                    }

                    const appearanceKey = selectedAppearanceKey();
                    const character = ensureSettingsCharacter();
                    const currentAppearance = exactSelectedAppearance();
                    const appearance = ensureAppearance(character, appearanceKey, selectedFolder(), (currentAppearance && currentAppearance.label) || appearanceKey);
                    const variants = appearance.variants;
                    let overwrite = false;
                    if (variants[key] && window.confirm("既存variant「" + key + "」を上書きしますか？")) {
                        overwrite = true;
                    } else if (variants[key]) {
                        key = uniqueVariantKey(variants, key);
                    }
                    if (!settings.defaultCharacter) {
                        settings.defaultCharacter = characterName;
                    }
                    if (!character.defaultAppearance) {
                        character.defaultAppearance = appearanceKey;
                    }

                    setDialogStatus("基準立ち絵から初期frameを推定中: " + cleanStorage, false);
                    const referenceVariant = getReferenceVariant(settings);
                    const existingVariant = overwrite ? variants[key] : null;
                    const frameReferenceVariant = existingVariant || referenceVariant;
                    const fallbackFrame = frameReferenceVariant ? ensureFrame(frameReferenceVariant) : null;
                    const cacheKey = imageCacheKey(cleanStorage, existingVariant) || touchImageCache(cleanStorage);
                    touchSettingsVariantsForStorage(settings, cleanStorage, cacheKey);
                    buildInitialFrameFromReference(frameReferenceVariant, cleanStorage, fallbackFrame).then(function (frame) {
                        variants[key] = {
                            storage: cleanStorage,
                            frame: frame,
                            cacheKey: cacheKey,
                        };
                        saveSettings(settings);
                        component.data.pm.name = characterName;
                        component.data.pm.appearance = appearanceKey;
                        component.data.pm.variant = key;
                        component.data.pm.position = component.data.pm.position || "center";
                        setDialogStatus((overwrite ? "上書きしました: " : "追加しました: ") + characterName + " / " + appearanceKey + " / " + key, false);
                        close();
                        openTuner(component);
                    });
                });
            };

            projectCharacters.forEach(function (character) {
                jCharacter.append($("<option></option>").val(character.name).text(character.name + (settings.characters[character.name] ? "  (登録済み)" : "")));
            });
            jCharacter.val(selectedCharacter.name);

            jTitle.append(jClose);
            jDrop.append($("<div></div>").text("新規立ち絵をここへドラッグ&ドロップ"));
            jDrop.append($("<div></div>").css({ margin: "8px 0" }).text("または"));
            jDrop.append(jFileInput);
            jPreview.append(jPreviewImage);
            jBody.append($("<div></div>").css({
                display: "grid",
                gridTemplateColumns: "110px 1fr",
                gap: "8px",
                alignItems: "center",
                marginBottom: "8px",
            })
                .append($("<label></label>").text("キャラクター"), jCharacter)
                .append($("<label></label>").text("立ち絵セット"), jAppearanceControl)
                .append($("<label></label>").text("variantキー"), jVariantKey)
                .append($("<label></label>").text("保存名"), jSaveName));
            jBody.append(jPath, jDrop);
            jBody.append($("<div class='tatie-import-main'></div>").css({
                display: "grid",
                gridTemplateColumns: "250px 1fr",
                gap: "12px",
            }).append(jList, jPreview));
            jBody.append($("<div class='tatie-import-actions'></div>").css({
                display: "flex",
                gap: "8px",
                marginTop: "8px",
            }).append(jAdd, jRefresh, jCancel));
            jBody.append(jStatus);
            jWindow.append(jTitle, jBody);
            jOverlay.append(jWindow);
            $("body").append(jOverlay);

            jCharacter.on("change", selectCharacter);
            jAppearance.on("change", selectAppearance);
            jAddAppearance.on("click", addAppearance);
            jDeleteAppearance.on("click", deleteAppearance);
            jList.on("change", function () {
                pendingFile = null;
                const option = jList.find("option:selected");
                const fileName = option.val() || "";
                const path = option.attr("data-path") || "";
                if (fileName) {
                    const base = variantKeyFromStorage(fileName);
                    const storage = selectedExistingStorage();
                    const variants = exactSelectedVariants();
                    jVariantKey.val(uniqueVariantKey(variants, normalizeVariantKey(base)));
                    jSaveName.val(base);
                    setPreviewSrc(appendCacheKey(path, imageCacheKey(storage) || String(Date.now())));
                }
            });
            jList.on("dblclick", addSelectedCharacter);
            jDrop.on("dragover", function (event) {
                event.preventDefault();
                event.stopPropagation();
                jDrop.addClass("active");
                if (event.originalEvent.dataTransfer) {
                    event.originalEvent.dataTransfer.dropEffect = "copy";
                }
            });
            jDrop.on("dragleave", function (event) {
                event.preventDefault();
                event.stopPropagation();
                jDrop.removeClass("active");
            });
            jDrop.on("drop", function (event) {
                const files = event.originalEvent.dataTransfer && event.originalEvent.dataTransfer.files ? event.originalEvent.dataTransfer.files : [];
                event.preventDefault();
                event.stopPropagation();
                jDrop.removeClass("active");
                if (files.length) {
                    if (!isSupportedImageFile(files[0].name)) {
                        setDialogStatus("png / jpg / jpeg / gif / webp の画像ファイルを指定してください", true);
                        return;
                    }
                    setPendingFile(files[0]);
                }
            });
            jFileInput.on("change", function () {
                const files = this.files || [];
                if (files.length) {
                    if (!isSupportedImageFile(files[0].name)) {
                        setDialogStatus("png / jpg / jpeg / gif / webp の画像ファイルを指定してください", true);
                    } else {
                        setPendingFile(files[0]);
                    }
                }
                $(this).val("");
            });
            jVariantKey.on("input", function () {
                if (!pendingFile) {
                    return;
                }
                if (!jSaveName.val()) {
                    jSaveName.val(jVariantKey.val());
                }
            });
            jAdd.on("click", addSelectedCharacter);
            jRefresh.on("click", refreshList);
            jCancel.on("click", close);
            jClose.on("click", close);
            jOverlay.on("mousedown", function (event) {
                if (event.target === jOverlay.get(0)) {
                    close();
                }
            });

            selectCharacter();
        };

        const openTuner = function (component) {
            let settings;
            try {
                settings = loadSettings();
            } catch (e) {
                $.alert(e.message);
                return;
            }

            const pm = component.data.pm || {};
            const name = pm.name || settings.defaultCharacter || "";
            if (!settings.characters || !settings.characters[name]) {
                $.alert($tb.s("キャラクター設定が見つかりません: ") + name);
                return;
            }

            let variantKey = pm.variant || "normal";
            let positionKey = pm.position || "center";
            const scWidth = parseInt(app.tyrano.config.scWidth || 1280, 10);
            const scHeight = parseInt(app.tyrano.config.scHeight || 720, 10);
            const componentIndex = app.component.getComponentByCid(component.cid).index;
            const previewMap = app.component.makePreviewMapping(componentIndex);
            const backgroundUrl = previewMap.bg ? app.getProjectPath() + "data/bgimage/" + previewMap.bg : "";
            const character = settings.characters[name];
            ensureAppearances(character);
            let appearanceKey = getAppearanceKey(character, pm.appearance);
            let appearance = getAppearance(character, appearanceKey);

            installStyle();
            $(".tatie-builder-backdrop").remove();

            const jOverlay = $("<div class='tatie-builder-backdrop'></div>");
            const jWindow = $("<div class='tatie-builder-window'></div>");
            const jTitle = $("<div class='tatie-builder-title'></div>").text("立ち絵表示調整");
            const jClose = $("<button type='button' class='tatie-builder-close'>×</button>");
            const jStage = $("<div class='tatie-builder-stage'></div>").css({ width: scWidth + "px", height: scHeight + "px" });
            const jBg = $("<img class='tatie-builder-stage-bg'>");
            const jGrid = $("<div class='tatie-builder-grid'></div>");
            const jGhostLayer = $("<div class='tatie-builder-ghost-layer'></div>");
            const jPositionLayer = $("<div class='tatie-builder-position-layer'></div>");
            const jChara = $("<div class='tatie-builder-chara'></div>");
            const jCharaImg = $("<img>");
            const jPanel = $("<div class='tatie-builder-panel tatie-builder-edit-panel'></div>");
            const jComparePanel = $("<div class='tatie-builder-panel tatie-builder-compare-panel'></div>");
            const jToggleEditPanel = $("<button type='button' class='tatie-builder-panel-toggle tatie-builder-panel-toggle-left'></button>");
            const jToggleComparePanel = $("<button type='button' class='tatie-builder-panel-toggle tatie-builder-panel-toggle-right'></button>");
            const jAppearance = $("<select></select>");
            const jVariant = $("<select></select>");
            const jPosition = $("<select></select>");
            const jCompareCharacter = $("<select></select>");
            const jCompareAppearance = $("<select></select>");
            const jComparePosition = $("<select></select>");
            const jCompareVariant = $("<select></select>");
            const jCompareOpacity = $("<input type='number' min='0' max='1' step='0.05'>").val("0.22");
            const jCompareOpacitySlider = $("<input type='range' min='0' max='1' step='0.01'>").val("0.22");
            const jCompareFilter = $("<select></select>");
            const jWidth = $("<input type='number' step='1'>");
            const jHeight = $("<input type='number' step='1'>");
            const jLeft = $("<input type='number' step='1'>");
            const jTop = $("<input type='number' step='1'>");
            const jTargetOpacity = $("<input type='number' min='0' max='1' step='0.05'>").val("1");
            const jTargetOpacitySlider = $("<input type='range' min='0' max='1' step='0.01'>").val("1");
            const jKeepRatio = $("<input type='checkbox' checked>");
            const jShowAllPositions = $("<input type='checkbox'>");
            const jSyncCenterOnSave = $("<input type='checkbox' checked>");
            const jStatus = $("<div class='tatie-builder-status'></div>");

            if (backgroundUrl) {
                jBg.attr("src", backgroundUrl);
            }

            jChara.append(jCharaImg);
            jToggleEditPanel.text("編集設定を隠す");
            jToggleComparePanel.text("比較設定を隠す");
            jCompareFilter
                .append($("<option></option>").val("none").text("なし"))
                .append($("<option></option>").val("red").text("赤"))
                .append($("<option></option>").val("blue").text("青"))
                .append($("<option></option>").val("green").text("緑"))
                .append($("<option></option>").val("magenta").text("マゼンタ"))
                .append($("<option></option>").val("cyan").text("シアン"))
                .append($("<option></option>").val("yellow").text("黄"))
                .append($("<option></option>").val("mono").text("モノクロ"));

            jPanel.append($("<div class='tatie-builder-panel-title'></div>").text("編集対象"));
            jPanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("name"), $("<div></div>").text(name)));
            jPanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("appearance"), jAppearance));
            jPanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("variant"), jVariant));
            jPanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("position"), jPosition));
            jPanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("透過率"), $("<div class='tatie-builder-range-control'></div>").append(jTargetOpacitySlider, jTargetOpacity)));
            jPanel.append($("<div class='tatie-builder-grid-inputs'></div>")
                .append($("<div></div>").append($("<label></label>").text("width"), jWidth))
                .append($("<div></div>").append($("<label></label>").text("height"), jHeight))
                .append($("<div></div>").append($("<label></label>").text("left"), jLeft))
                .append($("<div></div>").append($("<label></label>").text("top"), jTop)));
            jPanel.append($("<label class='tatie-builder-checkrow'></label>").append(jKeepRatio).append(" 縦横比を維持"));
            jPanel.append($("<label class='tatie-builder-checkrow'></label>").append(jShowAllPositions).append(" 全positionを表示"));
            jPanel.append($("<label class='tatie-builder-checkrow' data-tatie-sync-center-row></label>").append(jSyncCenterOnSave).append(" center保存時にサイズ/Yをleft/rightへ同期"));
            jPanel.append($("<button type='button' class='tatie-builder-wide-action' data-tatie-add-variant></button>").text("差分を追加"));
            jPanel.append($("<button type='button' class='tatie-builder-wide-action' data-tatie-apply-variant-adjustment></button>").text("サイズ/Yを全差分へ同期"));
            jPanel.append($("<div class='tatie-builder-actions'></div>")
                .append($("<button type='button' data-tatie-reset></button>").text("リセット"))
                .append($("<button type='button' data-tatie-copy></button>").text("コピー"))
                .append($("<button type='button' data-tatie-save></button>").text("保存"))
                .append($("<button type='button' data-tatie-close></button>").text("閉じる")));
            jPanel.append(jStatus);
            jPanel.append($("<div class='tatie-builder-note'></div>").text("枠をドラッグ・リサイズして調整できます。"));

            jComparePanel.append($("<div class='tatie-builder-panel-title'></div>").text("比較対象"));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("キャラ"), jCompareCharacter));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("セット"), jCompareAppearance));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("位置"), jComparePosition));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("差分"), jCompareVariant));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("透過率"), $("<div class='tatie-builder-range-control'></div>").append(jCompareOpacitySlider, jCompareOpacity)));
            jComparePanel.append($("<div class='tatie-builder-row'></div>").append($("<label></label>").text("色フィルター"), jCompareFilter));

            jStage.append(jBg, jGrid, jGhostLayer, jPositionLayer, jChara, jPanel, jComparePanel, jToggleEditPanel, jToggleComparePanel);
            jWindow.append(jTitle, jClose, jStage);
            jOverlay.append(jWindow);
            $("body").append(jOverlay);

            let variants = appearance && appearance.variants ? appearance.variants : {};
            let variantKeys = Object.keys(variants);
            let compareName = name;
            let compareAppearanceKey = appearanceKey;
            let resetFrames = {};
            const refreshAppearanceOptions = function () {
                const appearances = ensureAppearances(character);
                const current = appearanceKey;
                jAppearance.empty();
                Object.keys(appearances).forEach(function (key) {
                    const item = appearances[key] || {};
                    const label = item.label && item.label !== key ? key + "  " + item.label : key;
                    jAppearance.append($("<option></option>").val(key).text(label));
                });
                if (jAppearance.find("option[value='" + current + "']").get(0)) {
                    jAppearance.val(current);
                } else {
                    appearanceKey = getAppearanceKey(character, "");
                    jAppearance.val(appearanceKey);
                }
            };
            const refreshVariantOptions = function () {
                jVariant.empty();
                variantKeys.forEach(appendVariantOption);
            };
            const captureResetFrames = function () {
                resetFrames = {};
                variantKeys.forEach(function (key) {
                    const variant = getVariant(settings, name, appearanceKey, key);
                    if (!variant) {
                        return;
                    }
                    resetFrames[key] = cloneFrame(ensureFrame(variant));
                });
            };
            captureResetFrames();

            const makeVariantLabel = function (key) {
                const variant = getVariant(settings, name, appearanceKey, key);
                return variant && variant.storage ? key + "  " + cleanStoragePath(variant.storage) : key;
            };
            const appendVariantOption = function (key) {
                const label = makeVariantLabel(key);
                jVariant.append($("<option></option>").val(key).text(label));
            };
            refreshAppearanceOptions();
            refreshVariantOptions();
            const makeAppearanceLabel = function (key, item) {
                item = item || {};
                return item.label && item.label !== key ? key + "  " + item.label : key;
            };
            const refreshCompareCharacterOptions = function () {
                const current = jCompareCharacter.val() || compareName || name;
                jCompareCharacter.empty();
                Object.keys(settings.characters || {}).forEach(function (key) {
                    const compareCharacter = settings.characters[key];
                    const appearances = ensureAppearances(compareCharacter);
                    const hasVariant = Object.keys(appearances).some(function (appearanceKey) {
                        return Object.keys((appearances[appearanceKey] && appearances[appearanceKey].variants) || {}).length > 0;
                    });
                    if (hasVariant) {
                        jCompareCharacter.append($("<option></option>").val(key).text(key));
                    }
                });
                if (jCompareCharacter.find("option[value='" + current + "']").get(0)) {
                    jCompareCharacter.val(current);
                } else if (jCompareCharacter.find("option[value='" + name + "']").get(0)) {
                    jCompareCharacter.val(name);
                } else {
                    jCompareCharacter.find("option:first").prop("selected", true);
                }
                compareName = jCompareCharacter.val() || name;
            };
            const refreshCompareAppearanceOptions = function () {
                const compareCharacter = settings.characters && settings.characters[compareName];
                const appearances = ensureAppearances(compareCharacter);
                const current = jCompareAppearance.val() || compareAppearanceKey || getAppearanceKey(compareCharacter, "");
                jCompareAppearance.empty();
                Object.keys(appearances).forEach(function (key) {
                    jCompareAppearance.append($("<option></option>").val(key).text(makeAppearanceLabel(key, appearances[key])));
                });
                if (jCompareAppearance.find("option[value='" + current + "']").get(0)) {
                    jCompareAppearance.val(current);
                } else {
                    const defaultKey = getAppearanceKey(compareCharacter, "");
                    if (jCompareAppearance.find("option[value='" + defaultKey + "']").get(0)) {
                        jCompareAppearance.val(defaultKey);
                    } else {
                        jCompareAppearance.find("option:first").prop("selected", true);
                    }
                }
                compareAppearanceKey = jCompareAppearance.val() || defaultAppearanceKey;
            };
            const resetCompareOptions = function () {
                const currentCompare = jCompareVariant.val();
                const compareVariants = getVariantMap(settings, compareName, compareAppearanceKey);
                const compareVariantKeys = Object.keys(compareVariants);
                jCompareVariant.empty();
                jCompareVariant.append($("<option></option>").val("__none").text("なし"));
                jCompareVariant.append($("<option></option>").val("__all").text("全差分"));
                compareVariantKeys.forEach(function (key) {
                    const variant = compareVariants[key];
                    const label = variant && variant.storage ? key + "  " + cleanStoragePath(variant.storage) : key;
                    jCompareVariant.append($("<option></option>").val(key).text(label));
                });
                if (currentCompare && jCompareVariant.find("option[value='" + currentCompare + "']").get(0)) {
                    jCompareVariant.val(currentCompare);
                } else {
                    jCompareVariant.val("__none");
                }
            };
            refreshCompareCharacterOptions();
            refreshCompareAppearanceOptions();
            resetCompareOptions();
            const switchAppearance = function (nextAppearanceKey) {
                appearanceKey = getAppearanceKey(character, nextAppearanceKey);
                appearance = getAppearance(character, appearanceKey);
                variants = appearance && appearance.variants ? appearance.variants : {};
                variantKeys = Object.keys(variants);
                if (variantKeys.indexOf(variantKey) === -1) {
                    variantKey = variantKeys[0] || "";
                }
                refreshAppearanceOptions();
                refreshVariantOptions();
                jVariant.val(variantKey);
                resetCompareOptions();
                captureResetFrames();
                updateFromSettings();
            };
            positionList.forEach(function (item) {
                jPosition.append($("<option></option>").val(item.val).text(item.val));
                jComparePosition.append($("<option></option>").val(item.val).text(item.val));
            });
            jComparePosition.prepend($("<option></option>").val("__current").text("表示位置と同じ"));
            jComparePosition.val("__current");
            if (variantKeys.indexOf(variantKey) === -1) {
                variantKey = variantKeys[0] || "";
            }
            if (!positionKey) {
                positionKey = "center";
            }
            jVariant.val(variantKey);
            jPosition.val(positionKey);
            resetCompareOptions();

            const currentVariant = function () {
                return getVariant(settings, name, appearanceKey, variantKey);
            };

            const currentFrame = function () {
                return ensureFrame(currentVariant());
            };

            const currentPosition = function () {
                const frame = currentFrame();
                if (!frame.positions[positionKey]) {
                    frame.positions[positionKey] = { left: 0, top: 0 };
                }
                return frame.positions[positionKey];
            };

            const setStatus = function (message, isError) {
                jStatus.text(message);
                jStatus.css("color", isError ? "#ffb1b1" : "#b7f7cc");
            };
            const clampUnit = function (value, fallback) {
                return Math.max(0, Math.min(numberOr(value, fallback), 1));
            };
            const syncRangeNumber = function (jRange, jNumber, value, fallback) {
                const nextValue = clampUnit(value, fallback);
                const displayValue = String(Math.round(nextValue * 100) / 100);
                jRange.val(nextValue);
                jNumber.val(displayValue);
                return nextValue;
            };
            const updateTargetOpacity = function (value) {
                const opacity = syncRangeNumber(jTargetOpacitySlider, jTargetOpacity, value, 1);
                jChara.css("opacity", opacity);
            };
            const updateCompareOpacity = function (value) {
                return syncRangeNumber(jCompareOpacitySlider, jCompareOpacity, value, 0.22);
            };
            const compareFilterCss = function () {
                const filterKey = jCompareFilter.val() || "none";
                const filters = {
                    none: "none",
                    red: "sepia(1) saturate(8) hue-rotate(315deg)",
                    blue: "sepia(1) saturate(8) hue-rotate(170deg)",
                    green: "sepia(1) saturate(8) hue-rotate(65deg)",
                    magenta: "sepia(1) saturate(8) hue-rotate(255deg)",
                    cyan: "sepia(1) saturate(8) hue-rotate(135deg)",
                    yellow: "sepia(1) saturate(8) hue-rotate(25deg)",
                    mono: "grayscale(1) contrast(1.25)",
                };
                return filters[filterKey] || "none";
            };
            const setPanelVisible = function (jTargetPanel, jButton, isVisible, visibleLabel, hiddenLabel) {
                jTargetPanel.toggle(isVisible);
                jButton.text(isVisible ? visibleLabel : hiddenLabel);
            };
            const refreshCenterSyncState = function () {
                const isCenter = positionKey === "center";
                jSyncCenterOnSave.prop("disabled", !isCenter);
                jPanel.find("[data-tatie-sync-center-row]").css("opacity", isCenter ? "1" : "0.48");
            };

            let lockedAspectRatio = 1;
            const getFrameAspectRatio = function (frame) {
                const width = numberOr(frame.width, 0);
                const height = numberOr(frame.height, 0);
                return width > 0 && height > 0 ? width / height : 1;
            };
            const refreshLockedAspectRatio = function (frame) {
                lockedAspectRatio = getFrameAspectRatio(frame);
                return lockedAspectRatio;
            };

            const buildInitialFrameForNewVariant = function (baseVariant, newStorage) {
                return buildInitialFrameFromReference(baseVariant, newStorage, ensureFrame(baseVariant));
            };

            const addVariant = function (storage, requestedKey) {
                const cleanStorage = cleanStoragePath(storage);
                if (!cleanStorage) {
                    return Promise.resolve(false);
                }

                const baseVariant = currentVariant();
                if (!baseVariant) {
                    setStatus("基準にするvariantが見つかりません", true);
                    return Promise.resolve(false);
                }

                const suggestedKey = uniqueVariantKey(variants, variantKeyFromStorage(cleanStorage));
                let inputKey = requestedKey || "";
                if (!inputKey) {
                    inputKey = window.prompt("追加するvariantキー", suggestedKey);
                    if (inputKey === null) {
                        return Promise.resolve(false);
                    }
                }

                let key = inputKey.replace(/[^\w]+/g, "_").replace(/^_+|_+$/g, "");
                if (!key) {
                    setStatus("variantキーが空です", true);
                    return Promise.resolve(false);
                }
                let overwrite = false;
                if (variants[key] && window.confirm("既存variant「" + key + "」を上書きしますか？")) {
                    overwrite = true;
                } else if (variants[key]) {
                    key = uniqueVariantKey(variants, key);
                }

                setStatus("差分を追加中: " + cleanStorage, false);
                const frameReferenceVariant = overwrite ? variants[key] : baseVariant;
                const cacheKey = imageCacheKey(cleanStorage, frameReferenceVariant) || touchImageCache(cleanStorage);
                touchSettingsVariantsForStorage(settings, cleanStorage, cacheKey);
                return buildInitialFrameForNewVariant(frameReferenceVariant, cleanStorage).then(function (frame) {
                    variants[key] = {
                        storage: cleanStorage,
                        frame: frame,
                        cacheKey: cacheKey,
                    };
                    resetFrames[key] = cloneFrame(frame);
                    variantKeys = Object.keys(variants);
                    jVariant.empty();
                    variantKeys.forEach(appendVariantOption);
                    variantKey = key;
                    jVariant.val(variantKey);
                    resetCompareOptions();
                    updateFromSettings();
                    setStatus((overwrite ? "差分を上書きしました。" : "差分を追加しました。") + "調整後に保存してください: " + key, false);
                    return true;
                }).catch(function () {
                    setStatus("差分追加に失敗しました", true);
                    return false;
                });
            };

            const writeVariantImportedFile = function (file, targetPath) {
                return writeImportedFile(file, targetPath, function (message) {
                    setStatus(message, true);
                });
            };

            const importDroppedVariantFile = function (file) {
                return new Promise(function (resolve) {
                    if (!file) {
                        setStatus("ファイルを取得できませんでした", true);
                        resolve(false);
                        return;
                    }
                    if (!isSupportedImageFile(file.name)) {
                        $.alert("png / jpg / jpeg / gif / webp の画像ファイルを指定してください");
                        resolve(false);
                        return;
                    }

                    const variant = currentVariant();
                    const currentStorage = variant ? cleanStoragePath(variant.storage) : "";
                    const pathParts = currentStorage.split("/");
                    pathParts.pop();
                    const currentFolder = pathParts.join("/");
                    const defaultName = sanitizeFileBase(file.name);
                    const inputName = window.prompt("保存ファイル名（拡張子なしでも可）", defaultName);
                    if (inputName === null) {
                        resolve(false);
                        return;
                    }

                    const fileName = makeImageFileName(inputName, file.name);
                    const folderPrefix = currentFolder ? currentFolder + "/" : "";
                    const storage = folderPrefix + fileName;
                    const targetDir = app.getDataPath() + "fgimage/" + folderPrefix;
                    const targetPath = targetDir + fileName;

                    if (!app.io.exists(targetDir)) {
                        app.io.mkdir(targetDir);
                    }
                    if (app.io.exists(targetPath) && !window.confirm("「" + fileName + "」は既に存在します。上書きしますか？")) {
                        resolve(false);
                        return;
                    }

                    setStatus("画像を保存中: " + fileName, false);
                    writeVariantImportedFile(file, targetPath).then(function (saved) {
                        if (!saved) {
                            resolve(false);
                            return;
                        }
                        touchSettingsVariantsForStorage(settings, storage, touchImageCache(storage));
                        addVariant(storage, sanitizeFileBase(fileName)).then(resolve);
                    });
                });
            };

            const installSelectFileImportHook = function () {
                let active = true;
                let hintTimer = null;
                let timeoutTimer = null;

                const cleanup = function () {
                    if (!active) {
                        return;
                    }
                    active = false;
                    document.removeEventListener("dragover", onDragOver, true);
                    document.removeEventListener("drop", onDrop, true);
                    document.removeEventListener("change", onChange, true);
                    clearInterval(hintTimer);
                    clearTimeout(timeoutTimer);
                };

                const closeDialog = function (jDialog) {
                    jDialog.find(".button_window_close").trigger("click");
                    cleanup();
                };

                const getTargetDialog = function (eventTarget, selector) {
                    const jTarget = $(eventTarget);
                    const jDialog = jTarget.closest(".modal.SelectFile");
                    if (!jDialog.length || !jTarget.closest(selector).length) {
                        return $();
                    }
                    return jDialog;
                };

                const handleFile = function (jDialog, file) {
                    if (!active) {
                        return;
                    }
                    importDroppedVariantFile(file).then(function (imported) {
                        if (imported) {
                            closeDialog(jDialog);
                        }
                    });
                };

                function onDragOver(event) {
                    const jDialog = getTargetDialog(event.target, ".file_draggable");
                    if (!jDialog.length) {
                        return;
                    }
                    event.preventDefault();
                    event.stopPropagation();
                    if (event.dataTransfer) {
                        event.dataTransfer.dropEffect = "copy";
                    }
                    jDialog.find(".add-file-upload-block").addClass("active");
                }

                function onDrop(event) {
                    const jDialog = getTargetDialog(event.target, ".file_draggable");
                    if (!jDialog.length) {
                        return;
                    }
                    const files = event.dataTransfer && event.dataTransfer.files ? event.dataTransfer.files : [];
                    if (!files.length) {
                        return;
                    }
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    handleFile(jDialog, files[0]);
                }

                function onChange(event) {
                    const jDialog = getTargetDialog(event.target, ".button_input_file");
                    if (!jDialog.length) {
                        return;
                    }
                    const files = event.target && event.target.files ? event.target.files : [];
                    if (!files.length) {
                        return;
                    }
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();
                    handleFile(jDialog, files[0]);
                    $(event.target).val("");
                }

                const enhanceDialog = function () {
                    const jDialog = $(".modal.SelectFile").last();
                    if (!jDialog.length) {
                        return;
                    }
                    const jDropArea = jDialog.find(".add-file-upload-block");
                    if (!jDropArea.length || jDropArea.data("tatie-import-hint")) {
                        return;
                    }
                    jDropArea.data("tatie-import-hint", true);
                    jDropArea.css({
                        borderColor: "#4aa3ff",
                        background: "#f6fbff",
                    });
                    jDropArea.append($("<div></div>").css({
                        marginTop: "6px",
                        color: "#2d6f9f",
                        fontSize: "12px",
                    }).text("ここへ画像をドロップすると、保存名を指定してvariantへ追加します"));
                };

                document.addEventListener("dragover", onDragOver, true);
                document.addEventListener("drop", onDrop, true);
                document.addEventListener("change", onChange, true);
                hintTimer = setInterval(function () {
                    if (!$(".modal.SelectFile").length) {
                        cleanup();
                        return;
                    }
                    enhanceDialog();
                }, 100);
                timeoutTimer = setTimeout(cleanup, 120000);
                enhanceDialog();
            };

            const getCurrentVariantFolder = function () {
                const variant = currentVariant();
                const currentStorage = variant ? cleanStoragePath(variant.storage) : "";
                if (!currentStorage && appearance && appearance.folder) {
                    return cleanStoragePath(appearance.folder);
                }
                const pathParts = currentStorage.split("/");
                pathParts.pop();
                return pathParts.join("/");
            };

            const openVariantImportDialog = function () {
                $(".tatie-import-backdrop").remove();

                const currentFolder = getCurrentVariantFolder();
                const folderPrefix = currentFolder ? currentFolder + "/" : "";
                const targetDir = app.getDataPath() + "fgimage/" + folderPrefix;
                if (!app.io.exists(targetDir)) {
                    app.io.mkdir(targetDir);
                }

                const jOverlay = $("<div class='tatie-import-backdrop'></div>").css({
                    position: "fixed",
                    left: 0,
                    top: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 1000000,
                    background: "rgba(0,0,0,.22)",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "center",
                    paddingTop: "54px",
                });
                const jWindow = $("<div class='tatie-import-window'></div>").css({
                    width: "650px",
                    background: "#fff",
                    color: "#333",
                    border: "1px solid #aaa",
                    boxShadow: "0 10px 36px rgba(0,0,0,.35)",
                });
                const jTitle = $("<div class='tatie-import-title'></div>").text("立ち絵差分を追加").css({
                    height: "34px",
                    lineHeight: "34px",
                    padding: "0 12px",
                    background: "#5b5a50",
                    color: "#fff",
                    fontWeight: 700,
                    position: "relative",
                });
                const jClose = $("<button type='button' class='tatie-import-close'>×</button>").css({
                    position: "absolute",
                    right: "10px",
                    top: "5px",
                    border: 0,
                    background: "transparent",
                    color: "#fff",
                    fontSize: "22px",
                    lineHeight: "22px",
                    cursor: "pointer",
                });
                const jBody = $("<div class='tatie-import-body'></div>").css({ padding: "12px" });
                const jPath = $("<div class='tatie-import-path'></div>").text("保存先: data/fgimage/" + folderPrefix).css({
                    fontSize: "12px",
                    color: "#555",
                    marginBottom: "8px",
                });
                const jDrop = $("<div class='tatie-import-drop'></div>").css({
                    border: "2px dashed #4aa3ff",
                    background: "#f6fbff",
                    textAlign: "center",
                    padding: "18px 10px",
                    color: "#2d6f9f",
                    marginBottom: "10px",
                });
                const jFileInput = $("<input type='file' accept='.png,.jpg,.jpeg,.gif,.webp'>");
                const jList = $("<select class='tatie-import-list' size='14'></select>").css({
                    width: "100%",
                    height: "218px",
                });
                const jPreview = $("<div class='tatie-import-preview'></div>").css({
                    height: "218px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f7f7f7",
                    border: "1px solid #ddd",
                });
                const jPreviewImage = $("<img>").css({
                    maxWidth: "100%",
                    maxHeight: "100%",
                });
                const jAdd = $("<button type='button'></button>").text("追加");
                const jRefresh = $("<button type='button'></button>").text("更新");
                const jCancel = $("<button type='button'></button>").text("閉じる");

                const close = function () {
                    jOverlay.remove();
                };
                const refreshList = function () {
                    const selected = jList.val();
                    const items = app.io.getItems(targetDir) || [];
                    jList.empty();
                    items.forEach(function (item) {
                        if (item.type === "directory" || !isSupportedImageFile(item.item)) {
                            return;
                        }
                        jList.append($("<option></option>").val(item.item).text(item.item).attr("data-path", item.path));
                    });
                    if (selected && jList.find("option[value='" + selected + "']").get(0)) {
                        jList.val(selected);
                    } else {
                        jList.find("option:first").prop("selected", true);
                    }
                    jList.trigger("change");
                };
                const importFile = function (file) {
                    importDroppedVariantFile(file).then(function (imported) {
                        if (imported) {
                            close();
                        } else {
                            refreshList();
                        }
                    });
                };

                jTitle.append(jClose);
                jDrop.append($("<div></div>").text("追加したい画像をここへドラッグ&ドロップ"));
                jDrop.append($("<div></div>").css({ margin: "8px 0" }).text("または"));
                jDrop.append(jFileInput);
                jPreview.append(jPreviewImage);
                jBody.append(jPath, jDrop);
                jBody.append($("<div class='tatie-import-main'></div>").css({
                    display: "grid",
                    gridTemplateColumns: "220px 1fr",
                    gap: "12px",
                }).append(jList, jPreview));
                jBody.append($("<div class='tatie-import-actions'></div>").css({
                    display: "flex",
                    gap: "8px",
                    marginTop: "8px",
                }).append(jAdd, jRefresh, jCancel));
                jWindow.append(jTitle, jBody);
                jOverlay.append(jWindow);
                $("body").append(jOverlay);
                if (!$(".tatie-import-backdrop").get(0)) {
                    setStatus("差分追加ダイアログを表示できませんでした", true);
                    return;
                }

                jDrop.on("dragover", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    jDrop.addClass("active");
                    if (event.originalEvent.dataTransfer) {
                        event.originalEvent.dataTransfer.dropEffect = "copy";
                    }
                });
                jDrop.on("dragleave", function (event) {
                    event.preventDefault();
                    event.stopPropagation();
                    jDrop.removeClass("active");
                });
                jDrop.on("drop", function (event) {
                    const files = event.originalEvent.dataTransfer && event.originalEvent.dataTransfer.files ? event.originalEvent.dataTransfer.files : [];
                    event.preventDefault();
                    event.stopPropagation();
                    jDrop.removeClass("active");
                    if (files.length) {
                        importFile(files[0]);
                    }
                });
                jFileInput.on("change", function () {
                    const files = this.files || [];
                    if (files.length) {
                        importFile(files[0]);
                    }
                    $(this).val("");
                });
                jList.on("change", function () {
                    const option = jList.find("option:selected");
                    const fileName = option.val() || "";
                    const path = option.attr("data-path") || "";
                    jPreviewImage.attr("src", appendCacheKey(path, imageCacheKey(folderPrefix + fileName) || String(Date.now())));
                });
                jList.on("dblclick", function () {
                    jAdd.trigger("click");
                });
                jAdd.on("click", function () {
                    const fileName = jList.val();
                    if (!fileName) {
                        setStatus("追加する画像を選択してください", true);
                        return;
                    }
                    addVariant(folderPrefix + fileName).then(function (added) {
                        if (added) {
                            close();
                        }
                    });
                });
                jRefresh.on("click", refreshList);
                jCancel.on("click", close);
                jClose.on("click", close);
                jOverlay.on("mousedown", function (event) {
                    if (event.target === jOverlay.get(0)) {
                        close();
                    }
                });

                refreshList();
            };

            const openVariantFilePicker = function () {
                try {
                    openVariantImportDialog();
                } catch (e) {
                    setStatus("差分追加ダイアログを開けません: " + e.message, true);
                }
            };

            const renderGhosts = function () {
                jGhostLayer.empty();
                const compareKey = jCompareVariant.val();
                if (!compareKey || compareKey === "__none") {
                    return;
                }

                const opacity = updateCompareOpacity(jCompareOpacity.val());
                const filterCss = compareFilterCss();
                const compareVariants = getVariantMap(settings, compareName, compareAppearanceKey);
                const comparePositionKey = jComparePosition.val() === "__current" ? positionKey : jComparePosition.val();
                const keys = compareKey === "__all" ? Object.keys(compareVariants) : [compareKey];

                keys.forEach(function (key) {
                    const variant = getVariant(settings, compareName, compareAppearanceKey, key);
                    if (!variant) {
                        return;
                    }
                    const frame = cloneFrame(variant.frame);
                    const position = resolvePosition(frame, comparePositionKey);
                    const jGhost = $("<div class='tatie-builder-ghost'></div>").css({
                        width: frame.width + "px",
                        height: frame.height + "px",
                        left: position.left + "px",
                        top: position.top + "px",
                        opacity: opacity,
                    });
                    jGhost.append($("<img>").css("filter", filterCss).attr("src", fgImageSrc(variant.storage, variant)));
                    jGhost.append($("<div class='tatie-builder-position-label'></div>").text(compareName + " / " + key + " / " + comparePositionKey));
                    jGhostLayer.append(jGhost);
                });
            };

            const renderPositionPreview = function () {
                jPositionLayer.empty();
                if (!jShowAllPositions.prop("checked")) {
                    return;
                }

                const variant = currentVariant();
                if (!variant) {
                    return;
                }
                const frame = currentFrame();
                positionList.forEach(function (item) {
                    if (item.val === positionKey) {
                        return;
                    }
                    const position = frame.positions[item.val] || { left: 0, top: 0 };
                    const jPreview = $("<div class='tatie-builder-position-preview'></div>").css({
                        width: frame.width + "px",
                        height: frame.height + "px",
                        left: position.left + "px",
                        top: position.top + "px",
                        opacity: 0.34,
                    });
                    jPreview.append($("<img>").attr("src", fgImageSrc(variant.storage, variant)));
                    jPreview.append($("<div class='tatie-builder-position-label'></div>").text(item.val));
                    jPositionLayer.append(jPreview);
                });
            };

            const renderOverlays = function () {
                renderGhosts();
                renderPositionPreview();
            };

            const updateFromSettings = function () {
                const variant = currentVariant();
                if (!variant) {
                    setStatus("variant が見つかりません", true);
                    return;
                }
                const frame = currentFrame();
                const position = currentPosition();
                jWidth.val(Math.round(frame.width));
                jHeight.val(Math.round(frame.height));
                jLeft.val(Math.round(position.left));
                jTop.val(Math.round(position.top));
                jCharaImg.attr("src", fgImageSrc(variant.storage, variant));
                const aspectRatio = refreshLockedAspectRatio(frame);
                jChara.css({
                    width: frame.width + "px",
                    height: frame.height + "px",
                    left: position.left + "px",
                    top: position.top + "px",
                    transform: pm.reflect === "true" ? "scaleX(-1)" : "",
                });
                updateTargetOpacity(jTargetOpacity.val());
                try {
                    jChara.resizable("option", "aspectRatio", jKeepRatio.prop("checked") ? aspectRatio : false);
                } catch (e) {
                }
                renderOverlays();
                refreshCenterSyncState();
                setStatus("調整中: " + appearanceKey + " / " + variantKey + " / " + positionKey, false);
            };

            const readInputs = function (changedField) {
                const frame = currentFrame();
                const position = currentPosition();
                let width = numberOr(jWidth.val(), frame.width);
                let height = numberOr(jHeight.val(), frame.height);

                if (jKeepRatio.prop("checked") && (changedField === "width" || changedField === "height")) {
                    const aspectRatio = lockedAspectRatio > 0 ? lockedAspectRatio : refreshLockedAspectRatio(frame);
                    if (changedField === "width") {
                        height = Math.round(width / aspectRatio);
                        jHeight.val(height);
                    } else {
                        width = Math.round(height * aspectRatio);
                        jWidth.val(width);
                    }
                }

                frame.width = width;
                frame.height = height;
                position.left = numberOr(jLeft.val(), position.left);
                position.top = numberOr(jTop.val(), position.top);
                jChara.css({
                    width: frame.width + "px",
                    height: frame.height + "px",
                    left: position.left + "px",
                    top: position.top + "px",
                });
                try {
                    jChara.resizable("option", "aspectRatio", jKeepRatio.prop("checked") ? lockedAspectRatio : false);
                } catch (e) {
                }
                renderOverlays();
            };

            const applyCurrentAdjustmentToAllVariants = function (options) {
                options = options || {};
                const shouldConfirm = options.confirm !== false;
                const shouldUpdate = options.update !== false;
                const shouldStatus = options.status !== false;
                const excludedVariantKeys = options.excludeVariantKeys || {};
                readInputs();
                const sourceVariant = currentVariant();
                const sourceFrame = currentFrame();
                const sourceBaseFrame = resetFrames[variantKey] ? cloneFrame(resetFrames[variantKey]) : cloneFrame(sourceFrame);
                const sourcePosition = sourceFrame.positions[positionKey] || sourceFrame.positions.center || { left: 0, top: 0 };
                const sourceBasePosition = sourceBaseFrame.positions[positionKey] || sourceBaseFrame.positions.center || { left: 0, top: 0 };
                const sourceBaseWidth = numberOr(sourceBaseFrame.width, 0);
                const sourceBaseHeight = numberOr(sourceBaseFrame.height, 0);
                const scaleX = sourceBaseWidth > 0 ? numberOr(sourceFrame.width, sourceBaseWidth) / sourceBaseWidth : 1;
                const scaleY = sourceBaseHeight > 0 ? numberOr(sourceFrame.height, sourceBaseHeight) / sourceBaseHeight : 1;
                const syncedTop = numberOr(sourcePosition.top, numberOr(sourceBasePosition.top, 0));
                const targetVariantKeys = variantKeys.filter(function (key) {
                    return !excludedVariantKeys[key];
                });
                const excludedKeys = Object.keys(excludedVariantKeys).filter(function (key) {
                    return variantKeys.indexOf(key) !== -1;
                });

                if (!sourceVariant || !targetVariantKeys.length) {
                    if (shouldStatus) {
                        setStatus("反映先の差分がありません", true);
                    }
                    return false;
                }
                if (!Number.isFinite(scaleX) || !Number.isFinite(scaleY)) {
                    if (shouldStatus) {
                        setStatus("拡大率を計算できません", true);
                    }
                    return false;
                }
                if (shouldConfirm && !window.confirm("現在のサイズ倍率とY位置を、同じ立ち絵セット内の全差分へ同期します。\n基準: " + appearanceKey + " / " + variantKey + "\n対象: " + targetVariantKeys.length + " variants" + (excludedKeys.length ? "\n比較表示中の差分は除外: " + excludedKeys.join(", ") : "") + "\nX位置は既存の各position中心を保ちます。よろしいですか？")) {
                    return false;
                }

                targetVariantKeys.forEach(function (key) {
                    const variant = getVariant(settings, name, appearanceKey, key);
                    if (!variant) {
                        return;
                    }
                    const baseFrame = resetFrames[key] ? cloneFrame(resetFrames[key]) : cloneFrame(ensureFrame(variant));
                    const frame = ensureFrame(variant);
                    const baseWidth = numberOr(baseFrame.width, frame.width);
                    frame.width = Math.max(1, Math.round(baseWidth * scaleX));
                    frame.height = Math.max(1, Math.round(numberOr(baseFrame.height, frame.height) * scaleY));
                    frame.positions = frame.positions || {};
                    positionList.forEach(function (item) {
                        const basePosition = baseFrame.positions[item.val] || baseFrame.positions.center || { left: 0, top: 0 };
                        frame.positions[item.val] = {
                            left: key === variantKey && item.val === positionKey
                                ? Math.round(numberOr(sourcePosition.left, numberOr(basePosition.left, 0)))
                                : Math.round(numberOr(basePosition.left, 0) + ((baseWidth - frame.width) / 2)),
                            top: Math.round(syncedTop),
                        };
                    });
                });

                if (shouldUpdate) {
                    updateFromSettings();
                } else {
                    renderOverlays();
                }
                if (shouldStatus) {
                    setStatus("サイズ倍率とY位置を全差分へ同期しました: scale " + scaleX.toFixed(3) + " / " + scaleY.toFixed(3) + ", y " + Math.round(syncedTop) + (excludedKeys.length ? "（比較中の差分 " + excludedKeys.length + " 件は除外）" : ""), false);
                }
                return true;
            };

            const syncCurrentFrameToOtherPositions = function () {
                readInputs();
                const frame = currentFrame();
                const baseFrame = resetFrames[variantKey] ? cloneFrame(resetFrames[variantKey]) : cloneFrame(frame);
                const sourcePosition = frame.positions[positionKey] || frame.positions.center || { left: 0, top: 0 };
                const baseWidth = numberOr(baseFrame.width, frame.width);
                const syncedTop = numberOr(sourcePosition.top, 0);

                frame.positions = frame.positions || {};
                positionList.forEach(function (item) {
                    if (item.val === positionKey) {
                        frame.positions[item.val] = {
                            left: Math.round(numberOr(sourcePosition.left, 0)),
                            top: Math.round(syncedTop),
                        };
                        return;
                    }
                    const basePosition = baseFrame.positions[item.val] || baseFrame.positions.center || { left: 0, top: 0 };
                    frame.positions[item.val] = {
                        left: Math.round(numberOr(basePosition.left, 0) + ((baseWidth - frame.width) / 2)),
                        top: Math.round(syncedTop),
                    };
                });
                renderOverlays();
                return true;
            };

            const resizeFromWheel = function (event) {
                event.preventDefault();
                event.stopPropagation();

                const originalEvent = event.originalEvent || event;
                const frame = currentFrame();
                const position = currentPosition();
                const currentWidth = numberOr(frame.width, 1);
                const currentHeight = numberOr(frame.height, 1);
                const centerX = numberOr(position.left, 0) + (currentWidth / 2);
                const centerY = numberOr(position.top, 0) + (currentHeight / 2);
                const scale = originalEvent.deltaY < 0 ? 1.035 : 0.965;
                let nextWidth = currentWidth;
                let nextHeight = currentHeight;

                if (jKeepRatio.prop("checked")) {
                    nextWidth = currentWidth * scale;
                    nextHeight = currentHeight * scale;
                } else if (originalEvent.shiftKey) {
                    nextHeight = currentHeight * scale;
                } else {
                    nextWidth = currentWidth * scale;
                }

                frame.width = Math.max(1, Math.round(nextWidth));
                frame.height = Math.max(1, Math.round(nextHeight));
                position.left = Math.round(centerX - (frame.width / 2));
                position.top = Math.round(centerY - (frame.height / 2));
                jWidth.val(frame.width);
                jHeight.val(frame.height);
                jLeft.val(position.left);
                jTop.val(position.top);
                jChara.css({
                    width: frame.width + "px",
                    height: frame.height + "px",
                    left: position.left + "px",
                    top: position.top + "px",
                });
                renderOverlays();
            };

            jChara.draggable({
                scroll: false,
                drag: function (event, ui) {
                    const position = currentPosition();
                    position.left = Math.round(ui.position.left);
                    position.top = Math.round(ui.position.top);
                    jLeft.val(position.left);
                    jTop.val(position.top);
                    renderOverlays();
                },
            });
            jChara.resizable({
                handles: "all",
                aspectRatio: true,
                resize: function (event, ui) {
                    const frame = currentFrame();
                    frame.width = Math.round(ui.size.width);
                    frame.height = Math.round(ui.size.height);
                    jWidth.val(frame.width);
                    jHeight.val(frame.height);
                    renderPositionPreview();
                },
            });
            jChara.on("wheel", resizeFromWheel);

            jToggleEditPanel.on("click", function () {
                setPanelVisible(jPanel, jToggleEditPanel, !jPanel.is(":visible"), "編集設定を隠す", "編集設定を表示");
            });
            jToggleComparePanel.on("click", function () {
                setPanelVisible(jComparePanel, jToggleComparePanel, !jComparePanel.is(":visible"), "比較設定を隠す", "比較設定を表示");
            });
            jTargetOpacity.add(jTargetOpacitySlider).on("input change", function (event) {
                updateTargetOpacity($(event.target).val());
            });
            jAppearance.on("change", function () {
                switchAppearance(jAppearance.val());
            });
            jVariant.on("change", function () {
                variantKey = jVariant.val();
                resetCompareOptions();
                updateFromSettings();
            });
            jPosition.on("change", function () {
                positionKey = jPosition.val();
                updateFromSettings();
            });
            jCompareCharacter.on("change", function () {
                compareName = jCompareCharacter.val() || name;
                refreshCompareAppearanceOptions();
                resetCompareOptions();
                renderGhosts();
            });
            jCompareAppearance.on("change", function () {
                compareAppearanceKey = jCompareAppearance.val() || defaultAppearanceKey;
                resetCompareOptions();
                renderGhosts();
            });
            jComparePosition.on("change", function () {
                renderGhosts();
            });
            jCompareVariant.add(jCompareOpacity).add(jCompareOpacitySlider).add(jCompareFilter).on("input change", function (event) {
                if (event.target === jCompareOpacity.get(0) || event.target === jCompareOpacitySlider.get(0)) {
                    updateCompareOpacity($(event.target).val());
                }
                renderGhosts();
            });
            jWidth.add(jHeight).add(jLeft).add(jTop).on("input change", function (event) {
                let changedField = "";
                if (event.target === jWidth.get(0)) {
                    changedField = "width";
                } else if (event.target === jHeight.get(0)) {
                    changedField = "height";
                }
                readInputs(changedField);
            });
            jKeepRatio.on("change", function () {
                const frame = currentFrame();
                const aspectRatio = jKeepRatio.prop("checked") ? refreshLockedAspectRatio(frame) : false;
                jChara.resizable("option", "aspectRatio", aspectRatio);
            });
            jShowAllPositions.on("change", function () {
                renderPositionPreview();
            });
            jPanel.find("[data-tatie-add-variant]").on("click", function () {
                openVariantFilePicker();
            });
            jPanel.find("[data-tatie-apply-variant-adjustment]").on("click", function () {
                applyCurrentAdjustmentToAllVariants({ confirm: true });
            });
            jPanel.find("[data-tatie-reset]").on("click", function () {
                const variant = currentVariant();
                const resetFrame = resetFrames[variantKey];
                if (!variant || !resetFrame) {
                    setStatus("リセットできる基準がありません: " + variantKey, true);
                    return;
                }

                variant.frame = cloneFrame(resetFrame);
                updateFromSettings();
                setStatus("現在のvariantを開いた時点/最後に保存した時点へ戻しました: " + variantKey, false);
            });
            jPanel.find("[data-tatie-copy]").on("click", function () {
                const copied = copyText("window.TYRANO_TATIE_SETTINGS = " + JSON.stringify(settings, null, 4) + ";\n");
                setStatus(copied ? "settings.js 用テキストをコピーしました" : "コピーに失敗しました", !copied);
            });
            jPanel.find("[data-tatie-save]").on("click", function () {
                readInputs();
                const positionSynced = positionKey === "center" && jSyncCenterOnSave.prop("checked") && syncCurrentFrameToOtherPositions();
                component.data.pm.appearance = appearanceKey;
                component.data.pm.variant = variantKey;
                component.data.pm.position = positionKey;
                saveSettings(settings);
                captureResetFrames();
                updateFromSettings();
                setStatus(positionSynced ? "centerのサイズ/Yをleft/rightへ同期して保存しました" : "settings.js に保存しました", false);
            });
            const close = function () {
                jOverlay.remove();
            };
            jPanel.find("[data-tatie-close]").on("click", close);
            jClose.on("click", close);
            jOverlay.on("mousedown", function (event) {
                if (event.target === jOverlay.get(0)) {
                    close();
                }
            });

            updateFromSettings();
        };
    }

    defineComponents() {
        const TB = this.TB;
        const cmp = {};

        const loadSettingsForBuilder = function () {
            try {
                const path = app.getProjectPath() + "data/others/plugin/tatie/settings.js";
                const source = app.io.readFile(path);
                const match = source.match(/window\.TYRANO_TATIE_SETTINGS\s*=\s*([\s\S]*?);\s*$/);
                if (!match) {
                    return null;
                }
                return JSON.parse(match[1]);
            } catch (e) {
                return null;
            }
        };

        const settings = loadSettingsForBuilder() || { defaultCharacter: "", characters: {} };
        const getCurrentSettings = function () {
            return loadSettingsForBuilder() || settings;
        };
        const characterNames = Object.keys(settings.characters || {});
        const defaultCharacter = settings.defaultCharacter || characterNames[0] || "";
        const defaultAppearanceKey = "default";
        const getCharacterList = function () {
            const currentSettings = getCurrentSettings();
            return Object.keys(currentSettings.characters || {}).map(function (name) {
                return {
                    name: name,
                    val: name,
                };
            });
        };
        const getAppearances = function (character) {
            if (!character) {
                return {};
            }
            if (character.appearances) {
                return character.appearances;
            }
            if (character.variants) {
                const key = character.defaultAppearance || defaultAppearanceKey;
                const appearances = {};
                appearances[key] = {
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
        const getAppearanceList = function (name) {
            const currentSettings = getCurrentSettings();
            const character = currentSettings.characters && currentSettings.characters[name];
            const appearances = getAppearances(character);
            return Object.keys(appearances).map(function (key) {
                const item = appearances[key] || {};
                return {
                    name: item.label && item.label !== key ? key + "  " + item.label : key,
                    val: key,
                };
            });
        };
        const getVariantList = function (name, appearanceKey) {
            const currentSettings = getCurrentSettings();
            const character = currentSettings.characters && currentSettings.characters[name];
            const appearances = getAppearances(character);
            const resolvedAppearanceKey = getAppearanceKey(character, appearanceKey);
            const appearance = appearances[resolvedAppearanceKey] || {};
            const variants = appearance.variants || {};
            return Object.keys(variants).map(function (key) {
                return {
                    name: key,
                    val: key,
                };
            });
        };
        const defaultAppearanceList = getAppearanceList(defaultCharacter);
        const defaultAppearance = defaultAppearanceList[0] ? defaultAppearanceList[0].val : defaultAppearanceKey;
        const defaultVariantList = getVariantList(defaultCharacter, defaultAppearance);
        const defaultVariant = defaultVariantList[0] ? defaultVariantList[0].val : "";

        const positionList = [{
            name: TB.$.s("左"),
            val: "left",
        }, {
            name: TB.$.s("中央"),
            val: "center",
        }, {
            name: TB.$.s("右"),
            val: "right",
        }];

        const boolList = [{
            name: TB.$.s("しない"),
            val: "false",
        }, {
            name: TB.$.s("する"),
            val: "true",
        }];

        const modeList = [{
            name: TB.$.s("表示"),
            val: "show",
        }, {
            name: TB.$.s("変更"),
            val: "mod",
        }];

        const pageList = [{
            name: "fore",
            val: "fore",
        }, {
            name: "back",
            val: "back",
        }];

        this.defineBuilderTunerParam(TB, positionList);

        const getModeLabel = function (pm) {
            return pm && pm.mode === "show" ? TB.$.s("表示") : TB.$.s("変更");
        };

        const getComponentHeader = function (component) {
            const pm = component.data.pm || {};
            const appearance = pm.appearance || defaultAppearance || "";
            const variant = pm.variant || "";
            const variantLabel = appearance && variant ? appearance + ":" + variant : variant || appearance;
            return [
                getModeLabel(pm),
                pm.name || "",
                variantLabel,
                pm.position || "center",
            ].filter(function (value) {
                return value !== "";
            }).join(" / ");
        };

        const makeComponent = function (displayName, helpText) {
            return {
                info: {
                    default: true,
                    name: TB.$.s(displayName),
                    help: TB.$.s(helpText),
                    icon: "s-icon-user",
                },
                component: {
                    name: TB.$.s(displayName),
                    header: getComponentHeader,
                    component_type: "Simple",
                    default_view: {
                        icon: "s-icon-user",
                        icon_color: "#B8D9FF",
                        category: "plugin",
                    },
                    preview_tag: function (preview, component) {
                        const pm = component.data.pm;
                        if (!pm.name || !pm.variant) {
                            return;
                        }

                        const previewPm = TB.$.extend(true, {}, pm);
                        previewPm.appearance = previewPm.appearance || defaultAppearance;
                        previewPm.time = "10";
                        previewPm.wait = "false";
                        preview.map_chara[pm.name] = TB.$.tag(component.data.tag_name, previewPm) + "\n";
                    },
                    param_view: {
                    },
                    param: {
                        name: {
                            type: "Select",
                            name: TB.$.s("キャラクター名"),
                            help: TB.$.s("settings.js に定義されたキャラクターを指定します。"),
                            select_list: function () {
                                return getCharacterList();
                            },
                            default_val: defaultCharacter,
                        },
                        _tatie_character_manager: {
                            type: "TatieCharacterManager",
                            name: TB.$.s("キャラ追加"),
                            help: TB.$.s("chara_define.ks のキャラクターを settings.js に追加し、基準立ち絵から初期frameを推定します。"),
                            vital: false,
                        },
                        appearance: {
                            type: "Select",
                            name: TB.$.s("立ち絵セット"),
                            help: TB.$.s("服装差分・時代差分などの立ち絵セットを指定します。"),
                            select_list: function (param) {
                                const component = param.get("component");
                                const pm = component.data.pm || {};
                                return getAppearanceList(pm.name || defaultCharacter);
                            },
                            default_val: defaultAppearance,
                        },
                        variant: {
                            type: "Select",
                            name: TB.$.s("立ち絵差分"),
                            help: TB.$.s("settings.js に定義された立ち絵差分を指定します。"),
                            select_list: function (param) {
                                const component = param.get("component");
                                const pm = component.data.pm || {};
                                return getVariantList(pm.name || defaultCharacter, pm.appearance || defaultAppearance);
                            },
                            default_val: defaultVariant,
                        },
                        _tatie_variant_preview: {
                            type: "TatieVariantPreview",
                            name: TB.$.s("プレビュー"),
                            help: TB.$.s("選択中の立ち絵差分画像を表示します。"),
                            vital: false,
                        },
                        position: {
                            type: "Select",
                            name: TB.$.s("表示位置"),
                            help: TB.$.s("variant ごとに定義された左・中央・右の配置を使います。"),
                            select_list: positionList,
                            default_val: "center",
                        },
                        mode: {
                            type: "Select",
                            name: TB.$.s("モード"),
                            help: TB.$.s("表示は既存表示を消さずに出します。変更は同名キャラクターを消してから出します。"),
                            select_list: modeList,
                            default_val: "mod",
                        },
                        time: {
                            type: "Num",
                            name: TB.$.s("フェードイン時間"),
                            unit: "ms",
                            default_val: 500,
                            spinner: {
                                min: 0,
                                max: 10000,
                                step: 100,
                            },
                            validate: {
                                number: true,
                            },
                        },
                        wait: {
                            type: "Select",
                            name: TB.$.s("完了待ち"),
                            help: TB.$.s("true にするとフェードイン完了後に次のタグへ進みます。"),
                            select_list: boolList,
                            default_val: "false",
                        },
                        reflect: {
                            type: "Select",
                            name: TB.$.s("左右反転"),
                            select_list: boolList,
                            default_val: "false",
                        },
                        layer: {
                            type: "Text",
                            name: TB.$.s("レイヤ"),
                            default_val: "0",
                        },
                        page: {
                            type: "Select",
                            name: TB.$.s("ページ"),
                            select_list: pageList,
                            default_val: "fore",
                        },
                        _tatie_tuner: {
                            type: "TatieTuner",
                            name: TB.$.s("表示調整"),
                            help: TB.$.s("現在の name / appearance / variant / position を基準に、実画面サイズの領域上で表示位置とサイズを調整します。"),
                            vital: false,
                        },
                    },
                },
            };
        };

        cmp.tatie = makeComponent(
            "立ち絵表示・切替",
            "tatie を UI から編集できます。モードで表示と変更を切り替えます。"
        );

        return cmp;
    }

    test() {
    }
}

# HX1 Android 构建和更新

HX1 从原项目 v0.2.188 派生。电视桌面显示「红果短剧 HX1」。标准版包名为 `io.github.sxwdx8618.hongguohx1`，Android 5 兼容版额外使用 `.android5test` 后缀。原项目的证书和更新仓库都不适用于 HX1。

## 构建

使用 JDK 21、Gradle 8.13、Go 1.25、Android SDK 36 和 NDK 28。从源码根目录运行下列命令。正式包应使用同一个私有签名证书签名。Gradle 从 `ANDROID_KEYSTORE_FILE`、`ANDROID_KEYSTORE_PASSWORD`、`ANDROID_KEY_ALIAS` 和 `ANDROID_KEY_PASSWORD` 读取签名配置。

```sh
export HONGGUO_CORE_VERSION=1.0.0
VERSION="$HONGGUO_CORE_VERSION" bash scripts/build_android_binaries.sh
gradle -p android :app:testStandardDebugUnitTest :app:assembleStandardRelease
ANDROID_API=21 VERSION="$HONGGUO_CORE_VERSION" bash scripts/build_android_binaries.sh
gradle -p android -Pandroid5Compat=true :app:assembleStandardRelease
```

标准版最低 API 23，兼容版最低 API 21。两者均打包 `armeabi-v7a`、`arm64-v8a` 和 `x86_64` 的本机核心。每次发布要用实际签名生成的 APK 验证包名、架构、最低 Android 版本和签名，并至少在遥控器界面测试启动、返回、切清晰度、播放和选集。

## 发布与升级

发布目标为 `sxwdx8618-crypto/hongguo-tv-hx1`。标准版读取 `hx1/update.json`，Android 5 兼容版读取 `hx1/update-android5.json`。

1. 提升 `android/app/build.gradle` 中的名称和版本号，并使用现有私有密钥构建。
2. 在独立发布目录保存签名产物，命名为 `hongguo-tv-<版本>.apk` 和 `hongguo-tv-android5-<版本>.apk`。
3. 用 `scripts/generate_update.py --hx1` 为两个版本分别生成对应的清单。兼容版传入 `--variant android5` 和 `--min-sdk 21`。每份清单都应对应实际包的版本和字节。
4. 从发布目录对两个 APK 执行 `shasum -a 256`，将结果保存到 `SHA256SUMS.txt`。确认有发布权限后，运行 `python3 scripts/publish_public_release.py --hx1 --directory <发布目录> --notes <发布说明路径>`。发布器先核对 GitHub 上的文件，再更新清单。
5. 在上一版 HX1 的「设置 → 版本更新」检查，并验证能用同一签名从旧版升级。官方原版与 HX1 可以并存，各自保留独立账号和观看记录。

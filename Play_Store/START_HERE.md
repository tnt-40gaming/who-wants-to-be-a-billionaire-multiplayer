# Who Wants TO BE a BILLIONAIRE - Multiplayer version

Android source and Google Play listing kit • English • Games / Trivia

## Before building

1. Use com.billionaire.trivia_multiplayer_version as the Android application ID. In PWABuilder set Android Package ID to this same value before generating your bundle. This ID creates a separate app from the original. For updates use the same ID and signing identity as the published version. The proposed version is 1.3.0 (code 4).
2. The Android app is configured for https://who-wants-to-be-a-billionaire-multiplayer.onrender.com. Skip CONNECT_RENDER.bat unless changing servers. Verify pairing and a completed match on two physical devices before distributing the game.
3. Review Release/Server_and_testing.md. Address the prototype limitations before opening the game to the public.
4. The live policy at https://who-wants-to-be-a-billionaire-multiplayer.onrender.com/privacy matches Privacy/index.html. Confirm your developer support email in Play Console, verify actual data practices and keep the published copy and the in-app policy current. Use the public URL in App content.
5. Check your distribution rights for the game name, third-party references such as CR7 and Daredevil, background, video, sounds and questions. Confirm points remain entirely virtual.

## Build and sign

Open the extracted Billionaire_Android folder. Install Android Studio with SDK Platform 36, Android build tools and a compatible JDK (17 recommended). The project uses Android Gradle Plugin 8.10.1 and Gradle 8.11.1. The first build requires internet access. The Windows scripts use the Studio runtime when JAVA_HOME is unset and verify the Gradle download checksum.

Run BUILD_UNSIGNED_AAB.bat to run release lint and build app/build/outputs/bundle/release/app-release.aab. The script does not sign. BUILD_APK.bat is for debug testing only. The source archive does not contain an AAB or keystore. An Android build was not run here.

To sign locally using Android Studio, open Build → Generate Signed Bundle / APK → Android App Bundle. Choose app, your own upload keystore, its alias and the release variant. This generates a signed bundle from the project. For an update, keep the original upload key. Store keystores and passwords outside the project. Verify the signed AAB using jarsigner -verify -verbose -certs and confirm the expected upload certificate. Test the Play-delivered build on an internal track before production.

## Store listing

Use Listing/Title.txt for the 30-character Play field. The full name remains in Android’s app label and the full description. Paste the short and full descriptions and release notes from Listing. Upload Graphics/Icon_512x512.png and Graphics/Feature_1024x500.png in their respective fields. Upload the matching Screenshots subfolders in numeric order. Images show the packaged web UI rendered at device viewport sizes with sample players. They are not captures from a signed Android build. Compare them with the final build and replace any screen that differs. A YouTube preview is optional.

For the App content forms, review Privacy/Data_safety.md. Confirm your public support email, category, countries, pricing, content rating, target audience, app access and advertising declaration. Complete any testing and production-access steps shown for your account. Neither signing nor Play submission was performed.

## Official references

- https://support.google.com/googleplay/android-developer/answer/9866151
- https://support.google.com/googleplay/android-developer/answer/9859152
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://developer.android.com/google/play/requirements/target-sdk
- https://developer.android.com/studio/publish/app-signing

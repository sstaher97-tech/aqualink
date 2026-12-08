plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// The site the app opens. Change it here (or pass -PsiteUrl=...) when the client gets its own domain.
val siteUrl: String = (project.findProperty("siteUrl") as String?) ?: "https://aqualink-fq5d.vercel.app"
val appVersionCode: Int = ((project.findProperty("versionCode") as String?) ?: "1").toInt()

android {
    namespace = "dz.aqualink.swimmer"
    compileSdk = 34

    defaultConfig {
        applicationId = "dz.aqualink.swimmer"
        minSdk = 24
        targetSdk = 34
        versionCode = appVersionCode
        versionName = "1.0.$appVersionCode"
        buildConfigField("String", "SITE_URL", "\"$siteUrl\"")
    }

    signingConfigs {
        // A release key is used when provided through environment variables (GitHub secrets);
        // otherwise the build falls back to the debug key, which is fine for testing by sideloading.
        val ks = System.getenv("ANDROID_KEYSTORE_PATH")
        if (ks != null && file(ks).exists()) {
            create("release") {
                storeFile = file(ks)
                storePassword = System.getenv("ANDROID_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("ANDROID_KEY_ALIAS")
                keyPassword = System.getenv("ANDROID_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-ktx:1.9.2")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
}

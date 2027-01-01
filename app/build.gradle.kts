plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
}

android {
    namespace = "com.dnsswitch"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.tgfn.dnsswitch"
        minSdk = 24
        targetSdk = 34
        versionCode = 261003
        versionName = "26.10.3"
    }

    signingConfigs {
        create("githubTest") {
            storeFile = file("testkey_untrusted.jks")
            storePassword = "dnsswitch-untrusted-test"
            keyAlias = "dnsswitch-test"
            keyPassword = "dnsswitch-untrusted-test"
        }
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("githubTest")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        buildConfig = false
    }
    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.okhttp)
    implementation(files("libs/odohclient.aar"))
    testImplementation(libs.junit)
    testImplementation(libs.json)
}

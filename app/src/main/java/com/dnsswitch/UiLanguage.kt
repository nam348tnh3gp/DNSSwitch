package com.dnsswitch

import android.content.Context
import android.content.res.Configuration
import java.util.Locale

object UiLanguage {
    private const val PREFS = "dnsswitch_ui"
    private const val LANGUAGE = "language"

    fun save(context: Context, language: String) {
        if (language in setOf("zh", "en", "vi")) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(LANGUAGE, language)
                .apply()
        }
    }

    fun getString(context: Context, resourceId: Int): String {
        val language = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .getString(LANGUAGE, "zh") ?: "zh"
        val configuration = Configuration(context.resources.configuration)
        configuration.setLocale(Locale.forLanguageTag(language))
        return context.createConfigurationContext(configuration).getString(resourceId)
    }
}

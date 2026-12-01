package ph.badyet.app

import android.os.Build
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DynamicColorModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DynamicColorModule"

  private fun colorHex(resId: Int): String {
    val colorInt = ContextCompat.getColor(reactApplicationContext, resId)
    return String.format("#%06X", 0xFFFFFF and colorInt)
  }

  @ReactMethod
  fun getDynamicPalette(promise: Promise) {
    try {
      val map = Arguments.createMap()
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        map.putBoolean("supported", true)
        map.putString("heroTop", colorHex(android.R.color.system_accent1_900))
        map.putString("heroMid", colorHex(android.R.color.system_accent1_700))
        map.putString("heroGlow", colorHex(android.R.color.system_accent1_500))
        map.putString("primaryLight", colorHex(android.R.color.system_accent1_600))
        map.putString("primaryDark", colorHex(android.R.color.system_accent1_200))
        map.putString("primaryDeep", colorHex(android.R.color.system_accent1_800))
        map.putString("primarySoftLight", colorHex(android.R.color.system_accent1_100))
        map.putString("primarySoftDark", colorHex(android.R.color.system_accent1_900))
        map.putString("bgLight", colorHex(android.R.color.system_neutral1_50))
        map.putString("bgDark", colorHex(android.R.color.system_neutral1_900))
        map.putString("surfaceLight", colorHex(android.R.color.system_neutral1_10))
        map.putString("surfaceDark", colorHex(android.R.color.system_neutral1_800))
      } else {
        map.putBoolean("supported", false)
      }
      promise.resolve(map)
    } catch (e: Exception) {
      val fallback = Arguments.createMap()
      fallback.putBoolean("supported", false)
      promise.resolve(fallback)
    }
  }
}

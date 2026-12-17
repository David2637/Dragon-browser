package com.dragon.browser

import android.app.Activity
import android.os.Bundle
import android.graphics.Color
import android.graphics.Typeface
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.InputMethodManager
import android.content.Context
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebResourceRequest
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import android.content.SharedPreferences

class MainActivity : Activity() {
    private val red = Color.rgb(241, 59, 75)
    private val dark = Color.rgb(9, 9, 13)
    private val panel = Color.rgb(24, 24, 31)
    private lateinit var root: LinearLayout
    private lateinit var address: EditText
    private lateinit var title: TextView
    private lateinit var prefs: SharedPreferences
    private val tabs = mutableListOf<WebView>()
    private var active = 0

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = getSharedPreferences("dragon-browser", Context.MODE_PRIVATE)
        buildUi()
        newTab("https://www.google.com")
    }

    private fun buildUi() {
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(dark)
        }
        val brand = TextView(this).apply {
            text = "🐉  DRAGON"
            setTextColor(Color.WHITE)
            textSize = 20f
            typeface = Typeface.DEFAULT_BOLD
            letterSpacing = .18f
            gravity = Gravity.CENTER_VERTICAL
            setPadding(18, 12, 12, 12)
            setBackgroundColor(dark)
        }
        root.addView(brand, LinearLayout.LayoutParams(-1, dp(52)))

        val addressRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(10), dp(7), dp(10), dp(7))
            setBackgroundColor(panel)
        }
        address = EditText(this).apply {
            hint = "Search or enter website"
            setSingleLine(true)
            textSize = 15f
            setTextColor(Color.WHITE)
            setHintTextColor(Color.LTGRAY)
            setPadding(dp(12), 0, dp(8), 0)
            setBackgroundColor(dark)
            imeOptions = EditorInfo.IME_ACTION_GO
            setSelectAllOnFocus(true)
            setOnEditorActionListener { _, action, _ ->
                if (action == EditorInfo.IME_ACTION_GO || action == EditorInfo.IME_ACTION_DONE) {
                    navigate(address.text.toString()); true
                } else false
            }
        }
        addressRow.addView(address, LinearLayout.LayoutParams(0, dp(46), 1f))
        addressRow.addView(makeButton("GO") { navigate(address.text.toString()) }, LinearLayout.LayoutParams(dp(58), dp(46)))
        root.addView(addressRow)

        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setBackgroundColor(panel)
            setPadding(dp(4), dp(4), dp(4), dp(4))
        }
        listOf(
            "‹" to { goBack() },
            "›" to { goForward() },
            "⌂" to { home() },
            "+" to { newTab("https://www.google.com") },
            "Tabs" to { cycleTab() },
            "★" to { bookmark() }
        ).forEach { (label, action) ->
            controls.addView(makeButton(label, action), LinearLayout.LayoutParams(0, dp(44), 1f))
        }
        root.addView(controls)
        title = TextView(this).apply {
            text = "Ready to browse"
            setTextColor(Color.LTGRAY)
            textSize = 11f
            setPadding(dp(12), dp(4), dp(12), dp(4))
            setBackgroundColor(dark)
        }
        root.addView(title, LinearLayout.LayoutParams(-1, dp(25)))
        setContentView(root)
    }

    private fun makeButton(label: String, action: () -> Unit): Button =
        Button(this).apply {
            text = label
            textSize = 12f
            isAllCaps = false
            setTextColor(Color.WHITE)
            setBackgroundColor(red)
            setPadding(dp(2), 0, dp(2), 0)
            setOnClickListener { action() }
        }

    private fun newTab(url: String) {
        val web = WebView(this).apply {
            setBackgroundColor(Color.WHITE)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.loadsImagesAutomatically = true
            settings.javaScriptCanOpenWindowsAutomatically = false
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean = false
                override fun onPageFinished(view: WebView?, url: String?) {
                    if (tabs.getOrNull(active) === this@apply) {
                        address.setText(url ?: "")
                        this@MainActivity.title.text = this@apply.title ?: "Dragon Browser"
                    }
                }
            }
            webChromeClient = WebChromeClient()
        }
        tabs.add(web)
        active = tabs.lastIndex
        root.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        showOnlyActive()
        web.loadUrl(url)
        updateTabCount()
    }

    private fun showOnlyActive() {
        tabs.forEachIndexed { index, web ->
            val parent = web.parent as? ViewGroup
            if (parent == null) root.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
            web.visibility = if (index == active) View.VISIBLE else View.GONE
        }
        updateTabCount()
    }

    private fun navigate(input: String) {
        val value = input.trim()
        if (value.isEmpty()) return
        val url = when {
            value.startsWith("https://") || value.startsWith("http://") -> value
            value.contains(".") && !value.contains(" ") -> "https://$value"
            else -> "https://www.google.com/search?q=" + java.net.URLEncoder.encode(value, "UTF-8")
        }
        tabs.getOrNull(active)?.loadUrl(url)
        (getSystemService(INPUT_METHOD_SERVICE) as InputMethodManager)
            .hideSoftInputFromWindow(address.windowToken, 0)
    }

    private fun goBack() { tabs.getOrNull(active)?.let { if (it.canGoBack()) it.goBack() } }
    private fun goForward() { tabs.getOrNull(active)?.let { if (it.canGoForward()) it.goForward() } }
    private fun home() { tabs.getOrNull(active)?.loadUrl("https://www.google.com") }
    private fun cycleTab() {
        if (tabs.size < 2) {
            Toast.makeText(this, "1 tab open", Toast.LENGTH_SHORT).show()
            return
        }
        active = (active + 1) % tabs.size
        showOnlyActive()
    }
    private fun bookmark() {
        val url = tabs.getOrNull(active)?.url ?: return
        val saved = prefs.getStringSet("bookmarks", emptySet())!!.toMutableSet()
        saved.add(url)
        prefs.edit().putStringSet("bookmarks", saved).apply()
        Toast.makeText(this, "Bookmark saved", Toast.LENGTH_SHORT).show()
    }
    private fun updateTabCount() {
        if (::title.isInitialized) title.text = "Dragon Browser  •  ${tabs.size} tab(s)"
    }
    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    override fun onBackPressed() {
        val web = tabs.getOrNull(active)
        if (web?.canGoBack() == true) web.goBack() else super.onBackPressed()
    }

    override fun onDestroy() {
        tabs.forEach { it.destroy() }
        super.onDestroy()
    }
}

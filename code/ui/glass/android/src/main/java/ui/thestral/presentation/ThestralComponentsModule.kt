package ui.thestral.presentation

import android.view.View
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ThestralComponentsModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ThestralComponents")
    Constant("circularProgress") { true }
    View(MaterialProgressView::class) {
      Prop("configuration") { view: MaterialProgressView, config: ProgressConfiguration -> view.configuration = config }
      Prop("tint") { view: MaterialProgressView, color: Int? -> view.tint = color }
      Prop("track") { view: MaterialProgressView, color: Int? -> view.track = color }
      OnViewDidUpdateProps { view: MaterialProgressView -> view.update() }
    }
    View(MaterialDividerView::class) {
      Prop("configuration") { view: MaterialDividerView, config: DividerConfiguration -> view.configure(config) }
    }
    View(MaterialListItemView::class) {
      Events("onActivate", "onInputSize")
      Prop("configuration") { view: MaterialListItemView, config: ListItemConfiguration -> view.configure(config) }
    }
    View(MaterialCardHost::class) {
      Prop("configuration") { view: MaterialCardHost, config: CardConfiguration -> view.configure(config) }
      GroupView<MaterialCardHost> {
        AddChildView<View> { parent, child, index -> parent.content.addView(child, index) }
        GetChildCount { it.content.childCount }
        GetChildViewAt<View> { parent, index -> parent.content.getChildAt(index) }
        RemoveChildViewAt { parent, index -> parent.content.removeViewAt(index) }
        RemoveChildView<View> { parent, child -> parent.content.removeView(child) }
      }
    }
    View(MaterialTabsView::class) {
      Events("onInputChange")
      Prop("configuration") { view: MaterialTabsView, config: InputConfiguration -> view.configure(config) }
    }
  }
}

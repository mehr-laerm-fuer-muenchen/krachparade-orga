import { useData } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { defineComponent, h } from "vue";
import "./style.css";

// The default theme hides the footer on pages with a sidebar.
const DocFooter = defineComponent({
  setup() {
    const { theme } = useData();
    return () =>
      h("div", { class: "kp-footer" }, [
        h("p", { innerHTML: theme.value.footer.message }),
        h("p", theme.value.footer.copyright),
      ]);
  },
});

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { "doc-after": () => h(DocFooter) }),
};

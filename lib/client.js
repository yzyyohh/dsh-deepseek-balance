window.__ModuleLoader__.load({
	id: "@deepseek-ai/dsh-deepseek-balance",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		var react = require("react");
		var { useState, useEffect, useCallback } = react;

		var POLL_MS = 30000;
		var ROUTE = "/api/deepseek-balance";

		var styles = {
			badge: {
				display: "flex",
				alignItems: "center",
				gap: "4px",
				padding: "3px 8px",
				borderRadius: "6px",
				fontSize: "12px",
				lineHeight: "1",
				whiteSpace: "nowrap",
				color: "var(--text1, #e8eaf0)",
				background: "var(--card-bg, rgba(255,255,255,0.06))",
				cursor: "pointer",
				userSelect: "none"
			},
			rail: {
				justifyContent: "center",
				padding: "4px",
				width: "28px"
			},
			symbol: { fontWeight: 600, color: "var(--brand, #4d6bfe)" },
			value: { fontWeight: 600, fontVariantNumeric: "tabular-nums" }
		};

		function formatMoney(value) {
			if (typeof value !== "string" && typeof value !== "number") return "";
			var n = Number(value);
			if (!Number.isFinite(n)) return String(value);
			return n.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
		}

		function valueText(state) {
			if (state.status === "loading") return "\u2026";
			if (state.status === "error") return "!";
			var d = state.data;
			if (!d || d.ok === false) return "\u2014";
			var infos = d.value && d.value.balance_infos;
			if (!Array.isArray(infos) || infos.length === 0) return "\u2014";
			return formatMoney(infos[0].total_balance);
		}

		function buildTitle(state) {
			if (state.status === "loading") return "\u6b63\u5728\u83b7\u53d6 DeepSeek \u4f59\u989d\u2026";
			if (state.status === "error") return "\u4f59\u989d\u83b7\u53d6\u5931\u8d25: " + state.error;
			var d = state.data;
			if (!d || d.ok === false) {
				return "DeepSeek \u4f59\u989d\u4e0d\u53ef\u7528: " + ((d && d.error && d.error.message) || "\u672a\u77e5\u9519\u8bef");
			}
			var v = d.value;
			var info = v && v.balance_infos && v.balance_infos[0];
			var avail = v && v.is_available === true;
			var parts = [];
			if (info) {
				parts.push("\u4f59\u989d " + formatMoney(info.total_balance) + " " + info.currency);
				parts.push("\u5145\u503c " + formatMoney(info.topped_up_balance));
				parts.push("\u8d60\u9001 " + formatMoney(info.granted_balance));
			}
			parts.push(avail ? "\u53ef\u7528" : "\u4e0d\u53ef\u7528");
			return parts.join(" \u00b7 ");
		}

		function BalanceBadge(props) {
			var wide = props && props.wide !== false;
			var hookState = useState({ status: "loading" });
			var state = hookState[0];
			var setState = hookState[1];
			var refresh = useCallback(function() {
				var cancelled = false;
				setState(function(s) { return { status: s.status, data: s.data, refreshing: true }; });
				fetch(ROUTE)
					.then(function(r) { return r.json(); })
					.then(function(data) { if (!cancelled) setState({ status: "loaded", data: data, refreshing: false, at: Date.now() }); })
					.catch(function(error) { if (!cancelled) setState({ status: "error", error: String(error), refreshing: false, at: Date.now() }); });
				return function() { cancelled = true; };
			}, []);

			useEffect(function() {
				var cancel = refresh();
				var timer = setInterval(refresh, POLL_MS);
				return function() { cancel(); clearInterval(timer); };
			}, [refresh]);

			var badgeStyle = wide ? styles.badge : Object.assign({}, styles.badge, styles.rail);
			var title = buildTitle(state);
			var symbol = react.createElement("span", { style: styles.symbol }, "\u00a5");

			if (!wide) {
				return react.createElement("div", { title: title, style: badgeStyle, className: "dsh-balance-badge dsh-balance-badge--rail", "data-testid": "dsh-balance-badge" }, symbol);
			}
			return react.createElement("div", { title: title, style: badgeStyle, className: "dsh-balance-badge", "data-testid": "dsh-balance-badge" },
				symbol,
				react.createElement("span", { style: styles.value }, valueText(state)));
		}

		const inject = ["slots"];

		function apply(ctx) {
			ctx.slots.inject("sidebar.footer.action", function() {
				return ctx.slots.register(
					{ name: "sidebar.footer.action", id: "@deepseek-ai/dsh-deepseek-balance", order: 200, label: "DeepSeek \u4f59\u989d" },
					BalanceBadge
				);
			});
		}

		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

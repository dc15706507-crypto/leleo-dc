<template>
      <div class="nav-right">
        <div>
          <div :style="xs||sm?{'display':'none'}:{'font-size':'4rem'}" class="leleo-left-welcome" @dblclick="$emit('open-admin-password-dialog')">{{ configdata.welcometitle }}</div>
        </div>
        <div>
          <v-row align="center" class="nav-top-row">
            <v-col cols="12" md="8" class="pb-0">
              <v-card class="search-card" variant="tonal" rounded="xl">
                <div class="search-bar">
                  <v-menu location="bottom start">
                    <template v-slot:activator="{ props }">
                      <button
                        type="button"
                        class="engine-btn"
                        v-bind="props"
                        :aria-label="'搜索引擎：' + selectedEngine.title"
                      >
                        {{ selectedEngine.title }}
                        <v-icon icon="mdi-chevron-down" size="18"></v-icon>
                      </button>
                    </template>
                    <v-list class="glass-list">
                      <v-list-item
                        v-for="engine in searchEngines"
                        :key="engine.value"
                        @click="selectEngine(engine)"
                        density="compact"
                      >
                        <template v-slot:prepend>
                          <v-icon :icon="engine.icon" size="18" class="mr-2"></v-icon>
                        </template>
                        {{ engine.title }}
                      </v-list-item>
                    </v-list>
                  </v-menu>

                  <input
                    ref="searchInput"
                    v-model="searchQuery"
                    class="search-input"
                    type="text"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                    enterkeyhint="search"
                    :placeholder="isFiltering ? '继续输入以筛选站点…' : '搜索站点 / 输入网址 / 按 / 聚焦'"
                    aria-label="搜索站点或网页"
                    @keydown.enter="onEnter"
                    @keydown.down.prevent="moveActive(1)"
                    @keydown.up.prevent="moveActive(-1)"
                    @keydown.esc.prevent="clearSearch"
                  />

                  <button
                    type="button"
                    class="search-go"
                    :aria-label="isUrl ? '打开网址' : ('用 ' + selectedEngine.title + ' 搜索')"
                    :title="isUrl ? '打开网址' : '网页搜索'"
                    @click="performSearch"
                  >
                    <v-icon :icon="isUrl ? 'mdi-earth' : 'mdi-magnify'" size="20"></v-icon>
                  </button>
                </div>
                <div class="search-hint">
                  <template v-if="isFiltering">
                    匹配到 {{ searchMatches.length }} 个站点 · ↑↓ 选择 · Enter 打开 · Ctrl+Enter 网页搜索
                  </template>
                  <template v-else>
                    Enter 搜索 · Ctrl/⌘ + K 聚焦 · 粘贴网址可直接打开
                  </template>
                </div>
              </v-card>

              <typewriter class="typewriter-box" @dblclick="handleTypewriterDoubleClick"></typewriter>
            </v-col>

            <v-col cols="12" md="4" align="center">
              <v-card class="ma-3 clock-card" hover @dblclick="handleAddProjectClick">
                <template v-slot:title >
                  <span class="leleo-card-title clock-font">{{formattedTime}}</span>
                </template>
                <template v-slot:subtitle>
                  <span style="font-weight: bold;">{{formattedDate}}</span>
                </template>
                <turntable :color1="configdata.color.turntablecolor1" :color2="configdata.color.turntablecolor2" />
              </v-card>
            </v-col>
          </v-row>

          <div class="section-head">
            <v-chip
              prepend-icon="mdi-webhook"
              size="large"
              class="section-chip"
              title="点击显示全部站点"
              role="button"
              @click="resetFilters"
            >
              {{ isFiltering ? '搜索结果' : (showFavoritesOnly ? '我的收藏' : '部署项目') }}
            </v-chip>
            <v-chip
              v-if="isFiltering"
              size="small"
              class="ml-2 clear-chip"
              closable
              @click:close="clearSearch"
              @click="clearSearch"
            >
              清除筛选
            </v-chip>
            <v-chip
              size="small"
              class="ml-2 fav-filter-chip"
              :class="{ 'fav-filter-active': showFavoritesOnly }"
              :prepend-icon="showFavoritesOnly ? 'mdi-star' : 'mdi-star-outline'"
              @click="toggleFavoritesOnly"
            >
              收藏 {{ favoriteCount }}
            </v-chip>
            <v-spacer></v-spacer>
            <span class="section-count">{{ displayedCards.length }} 个站点</span>
          </div>

          <div v-if="recentCards.length && !isFiltering" class="recent-row">
            <span class="recent-label"><v-icon size="16">mdi-history</v-icon> 最近使用</span>
            <v-chip
              v-for="card in recentCards"
              :key="'recent-' + card.url"
              size="small"
              class="recent-chip"
              @click="openCard(card)"
            >
              {{ card.title }}
            </v-chip>
          </div>

          <v-container class="cards-container">
            <v-row>
              <v-col
                v-for="(entry, i) in displayedCards"
                :key="entry.item.url + '-' + entry.index"
                cols="6"
                md="4"
                lg="3"
                xl="2"
                :style="xs?{'padding': '6px'}:{}"
              >
                <v-card
                  class="project-card"
                  :class="{'draggable': isAdminMode, 'dragging': draggedIndex === entry.index, 'drag-over': dragOverIndex === entry.index, 'active': activeIndex === i}"
                  role="link"
                  tabindex="0"
                  :aria-label="entry.item.title + '：' + (entry.item.subtitle || '')"
                  @click="onCardClick(entry.item)"
                  @keydown.enter.prevent="onCardClick(entry.item)"
                  @dblclick="onCardDblClick(entry)"
                  :draggable="isAdminMode"
                  @dragstart="handleDragStart(entry.index, $event)"
                  @dragend="handleDragEnd"
                  @dragover.prevent="handleDragOver(entry.index, $event)"
                  @dragenter.prevent="handleDragEnter(entry.index)"
                  @dragleave="handleDragLeave(entry.index)"
                  @drop.prevent="handleDrop(entry.index, $event)"
                >
                  <div
                    class="card-cover"
                    :class="{ 'is-icon': isIconCard(entry) }"
                    :style="isIconCard(entry) ? fallbackStyle(entry.item) : null"
                  >
                    <template v-if="isIconCard(entry)">
                      <div v-if="!brokenImages[entry.index]" class="icon-badge">
                        <img
                          :src="entry.item.img"
                          :alt="entry.item.title"
                          loading="lazy"
                          decoding="async"
                          @load="onCoverLoad(entry.index, $event)"
                          @error="brokenImages[entry.index] = true"
                        />
                      </div>
                      <div
                        v-else
                        class="cover-fallback"
                        aria-hidden="true"
                      >{{ fallbackText(entry.item) }}</div>
                    </template>
                    <template v-else>
                      <img
                        v-if="!brokenImages[entry.index]"
                        :src="entry.item.img"
                        :alt="entry.item.title"
                        loading="lazy"
                        decoding="async"
                        @load="onCoverLoad(entry.index, $event)"
                        @error="brokenImages[entry.index] = true"
                      />
                      <div
                        v-else
                        class="cover-fallback"
                        :style="fallbackStyle(entry.item)"
                        aria-hidden="true"
                      >{{ fallbackText(entry.item) }}</div>
                    </template>

                    <button
                      type="button"
                      class="fav-btn"
                      :class="{ 'is-fav': isFavorite(entry.item.url) }"
                      :title="isFavorite(entry.item.url) ? '取消收藏' : '收藏到常用'"
                      :aria-label="isFavorite(entry.item.url) ? '取消收藏' : '收藏到常用'"
                      :aria-pressed="isFavorite(entry.item.url)"
                      @click.stop="toggleFavorite(entry.item)"
                    >
                      <v-icon :icon="isFavorite(entry.item.url) ? 'mdi-star' : 'mdi-star-outline'" size="20"></v-icon>
                    </button>
                  </div>

                  <v-card-title class="card-title">
                    <template v-for="(part, pi) in highlightParts(entry.item.title)" :key="'t' + pi">
                      <mark v-if="part.hit" class="search-mark">{{ part.text }}</mark>
                      <span v-else>{{ part.text }}</span>
                    </template>
                  </v-card-title>
                  <v-card-subtitle class="card-subtitle">
                    <template v-for="(part, pi) in highlightParts(entry.item.subtitle)" :key="'s' + pi">
                      <mark v-if="part.hit" class="search-mark">{{ part.text }}</mark>
                      <span v-else>{{ part.text }}</span>
                    </template>
                  </v-card-subtitle>

                  <v-card-actions class="card-actions">
                    <v-btn
                      :href="entry.item.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      :text="entry.item.go"
                      class="card-go"
                      @click.stop
                    ></v-btn>
                    <v-spacer></v-spacer>
                    <v-btn
                      v-if="isAdminMode"
                      icon
                      size="small"
                      color="error"
                      variant="text"
                      @click.stop="$emit('delete-project', entry.index)"
                      class="delete-btn"
                      aria-label="删除站点"
                    >
                      <v-icon size="small">mdi-delete</v-icon>
                    </v-btn>
                    <v-btn
                      :icon="entry.item.show ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                      size="small"
                      variant="text"
                      class="expand-btn"
                      aria-label="展开简介"
                      @click.stop="entry.item.show = !entry.item.show; projectcardsShow(entry.index);"
                    ></v-btn>
                  </v-card-actions>

                  <v-expand-transition>
                    <div v-show="entry.item.show">
                      <v-divider></v-divider>
                      <v-card-text class="card-text">{{ entry.item.text }}</v-card-text>
                    </div>
                  </v-expand-transition>
                </v-card>
              </v-col>
            </v-row>

            <div v-if="displayedCards.length === 0" class="empty-state">
              <template v-if="showFavoritesOnly && !isFiltering">
                <v-icon size="46" class="mb-2">mdi-star-outline</v-icon>
                <p>还没有收藏，点卡片右上角的 ☆ 就能收藏常用站点</p>
                <v-btn size="small" variant="tonal" class="empty-search-btn" @click="showFavoritesOnly = false">
                  查看全部站点
                </v-btn>
              </template>
              <template v-else>
                <v-icon size="46" class="mb-2">mdi-magnify-close</v-icon>
                <p>没有找到与「{{ searchQuery }}」相关的站点</p>
                <v-btn size="small" variant="tonal" class="empty-search-btn" @click="performSearch">
                  用 {{ selectedEngine.title }} 搜索
                </v-btn>
              </template>
            </div>
          </v-container>
        </div>
      </div>
</template>

<script>
import typewriter from '../components/typewriter.vue';
import turntable from '../components/turntable.vue';
import { useDisplay } from 'vuetify'

const STATS_KEY = 'dc-visit-stats';
const ENGINE_KEY = 'dc-search-engine';
const FAV_KEY = 'dc-favorites';

export default {
    components: {
        typewriter,turntable
    },
    props: ['configdata','formattedTime','formattedDate','projectcards','isAdminMode'],
	data() {
		return {
			searchQuery: '',
			selectedEngine: { title: 'Bing', value: 'bing', icon: 'mdi-microsoft-bing' },
      		searchEngines :[
				{ title: 'Bing', value: 'bing', icon: 'mdi-microsoft-bing' },
				{ title: 'Google', value: 'google', icon: 'mdi-google' },
				{ title: '百度', value: 'baidu', icon: 'mdi-magnify' },
				{ title: 'Yandex', value: 'yandex', icon: 'mdi-alpha-y-box' },
				{ title: 'DuckDuckGo', value: 'duckduckgo', icon: 'mdi-duck' },
			],
			draggedIndex: null,
			dragOverIndex: null,
			brokenImages: {},
			visitStats: {},
			favorites: [],
			showFavoritesOnly: false,
			activeIndex: -1,
			iconImages: {},
			cardClickTimer: null,
		}
	},
    setup() {
      const { xs,sm,md } = useDisplay();
      return {xs,sm,md};
    },
    computed: {
		isUrl(){
			const str = this.searchQuery.trim();
  			return this.isLikelyUrl(str);
		},
		isFiltering(){
			return this.searchQuery.trim().length > 0 && !this.isUrl;
		},
		// 搜索匹配（仍带上原始下标，保证编辑/删除/拖拽指向正确的数据）
		searchMatches(){
			const all = Array.isArray(this.projectcards) ? this.projectcards : [];
			const entries = all.map((item, index) => ({ item, index }));
			if (!this.isFiltering) return entries;
			const q = this.searchQuery.trim().toLowerCase();
			return entries.filter(({ item }) => {
				const haystack = [item.title, item.subtitle, item.text, item.url]
					.filter(Boolean).join(' ').toLowerCase();
				return haystack.includes(q);
			});
		},
		displayedCards(){
			if (!this.showFavoritesOnly) return this.searchMatches;
			return this.searchMatches.filter(({ item }) => this.isFavorite(item.url));
		},
		favoriteCount(){
			return this.favorites.length;
		},
		recentCards(){
			const all = Array.isArray(this.projectcards) ? this.projectcards : [];
			return all
				.filter(item => this.visitStats[item.url])
				.sort((a, b) => this.visitStats[b.url].last - this.visitStats[a.url].last)
				.slice(0, 6);
		}
	},
	watch: {
		searchQuery(){
			this.activeIndex = -1;
		},
		showFavoritesOnly(){
			this.activeIndex = -1;
		},
		displayedCards(){
			if (this.activeIndex >= this.displayedCards.length) this.activeIndex = -1;
		}
	},
	mounted(){
		this.loadStats();
		this.loadFavorites();
		this.restoreEngine();
		window.addEventListener('keydown', this.handleGlobalKey);
	},
	beforeUnmount(){
		window.removeEventListener('keydown', this.handleGlobalKey);
		if (this.cardClickTimer) {
			clearTimeout(this.cardClickTimer);
			this.cardClickTimer = null;
		}
	},
    methods:{
		projectcardsShow(key){
			for(let i = 0;i < this.projectcards.length;i++){
				if(i != key){
					this.projectcards[i].show = false;
				}
			}
		},
		loadStats(){
			try {
				this.visitStats = JSON.parse(localStorage.getItem(STATS_KEY) || '{}') || {};
			} catch (e) {
				this.visitStats = {};
			}
		},
		loadFavorites(){
			try {
				const saved = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
				this.favorites = Array.isArray(saved) ? saved.filter(Boolean) : [];
			} catch (e) {
				this.favorites = [];
			}
		},
		isFavorite(url){
			return !!url && this.favorites.includes(url);
		},
		toggleFavorite(item){
			if (!item || !item.url) return;
			const next = this.favorites.includes(item.url)
				? this.favorites.filter(u => u !== item.url)
				: [...this.favorites, item.url];
			this.favorites = next;
			try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch (e) { /* 隐私模式下忽略 */ }
		},
		toggleFavoritesOnly(){
			this.showFavoritesOnly = !this.showFavoritesOnly;
		},
		moveActive(delta){
			const total = this.displayedCards.length;
			if (total === 0) return;
			let next = this.activeIndex + delta;
			if (next < 0) next = total - 1;
			if (next >= total) next = 0;
			this.activeIndex = next;
			this.$nextTick(() => {
				const el = document.querySelector('.project-card.active');
				if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
			});
		},
		// 把匹配到的关键词切成片段，交给模板渲染成 <mark>，避免使用 v-html
		highlightParts(text){
			const raw = text == null ? '' : String(text);
			const q = this.searchQuery.trim();
			if (!q || this.isUrl) return [{ text: raw, hit: false }];
			const lower = raw.toLowerCase();
			const ql = q.toLowerCase();
			const parts = [];
			let cursor = 0;
			while (cursor < raw.length) {
				const idx = lower.indexOf(ql, cursor);
				if (idx === -1) {
					parts.push({ text: raw.slice(cursor), hit: false });
					break;
				}
				if (idx > cursor) parts.push({ text: raw.slice(cursor, idx), hit: false });
				parts.push({ text: raw.slice(idx, idx + q.length), hit: true });
				cursor = idx + q.length;
			}
			return parts.length ? parts : [{ text: raw, hit: false }];
		},
		recordVisit(url){
			if (!url) return;
			try {
				const stats = this.visitStats;
				const entry = stats[url] || { count: 0 };
				entry.count += 1;
				entry.last = Date.now();
				stats[url] = entry;
				localStorage.setItem(STATS_KEY, JSON.stringify(stats));
				this.visitStats = { ...stats };
			} catch (e) { /* 隐私模式下忽略 */ }
		},
		openCard(item){
			if (!item || !item.url) return;
			this.recordVisit(item.url);
			window.open(item.url, '_blank', 'noopener');
		},
		onCardClick(item){
			// 管理员模式：单击延迟 220ms 打开，若紧接着触发双击编辑则取消，避免编辑时误开标签页
			if (this.isAdminMode) {
				if (this.cardClickTimer) clearTimeout(this.cardClickTimer);
				this.cardClickTimer = setTimeout(() => {
					this.cardClickTimer = null;
					this.openCard(item);
				}, 220);
				return;
			}
			this.openCard(item);
		},
		onCardDblClick(entry){
			if (!this.isAdminMode) return;
			if (this.cardClickTimer) {
				clearTimeout(this.cardClickTimer);
				this.cardClickTimer = null;
			}
			this.$emit('open-edit-project-dialog', entry.index);
		},
		// 根据文件名先猜一下是不是图标，图片加载后会用真实宽高重新判断
		looksLikeIcon(img){
			return /\/icons\//.test(img || '') || /favicon|logo/i.test(img || '') || /\.ico(\?|$)/i.test(img || '');
		},
		isIconCard(entry){
			if (this.iconImages[entry.index] !== undefined) return this.iconImages[entry.index];
			return !!entry.item.icon || this.looksLikeIcon(entry.item.img);
		},
		onCoverLoad(index, event){
			const img = event && event.target;
			if (!img || !img.naturalWidth || !img.naturalHeight) return;
			const isIcon = img.naturalWidth / img.naturalHeight < 1.4;
			if (this.iconImages[index] !== isIcon) this.iconImages[index] = isIcon;
		},
		resetFilters(){
			this.searchQuery = '';
			this.showFavoritesOnly = false;
			this.activeIndex = -1;
		},
		restoreEngine(){
			try {
				const saved = localStorage.getItem(ENGINE_KEY);
				const found = this.searchEngines.find(e => e.value === saved);
				if (found) this.selectedEngine = found;
			} catch (e) { /* ignore */ }
		},
		selectEngine(engine){
			this.selectedEngine = engine;
			try { localStorage.setItem(ENGINE_KEY, engine.value); } catch (e) { /* ignore */ }
			if (this.searchQuery.trim() && !this.isUrl) this.performSearch();
		},
		clearSearch(){
			this.searchQuery = '';
		},
		focusSearch(){
			const el = this.$refs.searchInput;
			if (el && el.focus) el.focus();
		},
		handleGlobalKey(event){
			const tag = (event.target && event.target.tagName || '').toLowerCase();
			const typing = tag === 'input' || tag === 'textarea' || (event.target && event.target.isContentEditable);
			if ((event.key === '/' && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k')) {
				event.preventDefault();
				this.focusSearch();
			}
		},
		onEnter(event){
			if (event.ctrlKey || event.metaKey) {
				this.performSearch();
				return;
			}
			const query = this.searchQuery.trim();
			if (!query) return;
			if (this.isUrl) {
				this.openUrl(query);
				return;
			}
			if (this.activeIndex >= 0 && this.displayedCards[this.activeIndex]) {
				this.openCard(this.displayedCards[this.activeIndex].item);
				return;
			}
			if (this.displayedCards.length > 0) {
				this.openCard(this.displayedCards[0].item);
				return;
			}
			this.performSearch();
		},
		openUrl(rawUrl){
			let url = rawUrl;
			if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url)) {
				url = 'https://' + url;
			}
			window.open(url, '_blank', 'noopener');
		},
		performSearch() {
			const query = this.searchQuery.trim();
			if (!query) {
				this.focusSearch();
				return;
			}
			if (this.isUrl) {
				this.openUrl(query);
				return;
			}
			const engineUrls = {
				google: `https://www.google.com/search?q=${encodeURIComponent(query)}`,
				bing: `https://www.bing.com/search?q=${encodeURIComponent(query)}`,
				baidu: `https://www.baidu.com/s?wd=${encodeURIComponent(query)}`,
				yandex: `https://yandex.com/search/?text=${encodeURIComponent(query)}`,
				duckduckgo: `https://duckduckgo.com/?q=${encodeURIComponent(query)}`
			};
			window.open(engineUrls[this.selectedEngine.value], '_blank', 'noopener');
		},
		isLikelyUrl(input) {
			const str = (input || '').trim();
			if (!str || /\s/.test(str)) return false;

			// 情况1：明确包含协议头（http/https/ftp等）
			if (/^(https?|ftp):\/\//i.test(str)) return true;

			// 情况2：符合域名格式（支持国际化域名）
			const domainPattern = /^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i;

			// 情况3：localhost或IP地址
			const localPattern = /^(localhost|\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?(\/.*)?$/i;

			return domainPattern.test(str) || localPattern.test(str);
		},
		fallbackText(item){
			const url = item && item.url ? item.url : '';
			try {
				const host = new URL(url).hostname.replace(/^www\./, '');
				return (host[0] || '?').toUpperCase();
			} catch (e) {
				return (item && item.title ? item.title[0] : '?').toUpperCase();
			}
		},
		fallbackStyle(item){
			const seed = (item && (item.url || item.title)) || '';
			let hash = 0;
			for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 360;
			return {
				background: `linear-gradient(135deg, hsl(${hash} 58% 42%), hsl(${(hash + 48) % 360} 62% 28%))`
			};
		},
      handleAddProjectClick() {
        if (this.isAdminMode) {
          this.$emit('open-add-project-dialog');
        } else {
          this.$emit('show-admin-mode-required');
        }
      },
      handleEditProjectClick(key) {
        if (this.isAdminMode) {
          this.$emit('open-edit-project-dialog', key);
        } else {
          this.$emit('show-admin-mode-required');
        }
      },
      handleTypewriterDoubleClick() {
        if (this.isAdminMode) {
          this.$emit('open-typewriter-edit-dialog');
        } else {
          this.$emit('show-admin-mode-required');
        }
      },
      handleDragStart(index, event) {
        if (!this.isAdminMode) {
          event.preventDefault();
          return;
        }
        this.draggedIndex = index;
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/html', index);
        // 设置拖拽时的视觉效果
        event.target.style.opacity = '0.5';
      },
      handleDragEnd(event) {
        this.draggedIndex = null;
        this.dragOverIndex = null;
        event.target.style.opacity = '1';
      },
      handleDragOver(index, event) {
        if (!this.isAdminMode || this.draggedIndex === null) {
          return;
        }
        if (this.draggedIndex !== index) {
          event.dataTransfer.dropEffect = 'move';
        }
      },
      handleDragEnter(index) {
        if (!this.isAdminMode || this.draggedIndex === null) {
          return;
        }
        if (this.draggedIndex !== index) {
          this.dragOverIndex = index;
        }
      },
      handleDragLeave(index) {
        if (this.dragOverIndex === index) {
          this.dragOverIndex = null;
        }
      },
      handleDrop(targetIndex, event) {
        if (!this.isAdminMode || this.draggedIndex === null) {
          return;
        }
        event.preventDefault();
        const sourceIndex = this.draggedIndex;
        if (sourceIndex !== targetIndex) {
          this.$emit('swap-project-cards', sourceIndex, targetIndex);
        }
        this.draggedIndex = null;
        this.dragOverIndex = null;
      }
    }
};
</script>

<style scoped>
@import url(/css/app.less);
@import url(/css/mobile.less);

.nav-right {
	padding: 0 0.6rem 3rem 0.6rem;
}

/* ---------- 搜索栏 ---------- */
.search-card {
	padding: 4px 10px 2px 10px;
	border-radius: 20px !important;
	box-shadow: 0 6px 24px rgba(0, 0, 0, 0.16);
}

.search-bar {
	display: flex;
	align-items: center;
	gap: 6px;
}

.engine-btn {
	display: inline-flex;
	align-items: center;
	gap: 2px;
	border: none;
	background: transparent;
	color: var(--leleo-vcard-color);
	font-size: 0.85rem;
	font-weight: 600;
	padding: 8px 10px;
	border-radius: 12px;
	cursor: pointer;
	white-space: nowrap;
	transition: background 0.2s ease;
	&:hover {
		background: rgba(255, 255, 255, 0.14);
	}
}

.search-input {
	flex: 1;
	min-width: 0;
	background: transparent;
	border: none;
	outline: none;
	color: var(--leleo-vcard-color);
	font-size: 1rem;
	padding: 10px 4px;
	font-family: inherit;
	&::placeholder {
		color: var(--leleo-vcard-color);
		opacity: 0.55;
	}
}

.search-go {
	border: none;
	background: rgba(255, 255, 255, 0.16);
	color: var(--leleo-vcard-color);
	width: 38px;
	height: 38px;
	flex: 0 0 38px;
	border-radius: 50%;
	display: grid;
	place-items: center;
	cursor: pointer;
	transition: transform 0.2s ease, background 0.2s ease;
	&:hover {
		background: rgba(255, 255, 255, 0.3);
		transform: scale(1.06);
	}
}

.search-hint {
	font-size: 0.7rem;
	opacity: 0.62;
	padding: 2px 8px 4px 8px;
	line-height: 1.4;
}

.typewriter-box {
	min-height: 150px;
	cursor: pointer;
}

/* ---------- 分区标题 ---------- */
.section-head {
	display: flex;
	align-items: center;
	margin: 0.4rem 0.5rem 0.2rem 0.5rem;
	gap: 4px;
}
.section-count {
	font-size: 0.75rem;
	opacity: 0.6;
	margin-right: 0.6rem;
}

/* ---------- 最近使用 ---------- */
.recent-row {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 6px;
	margin: 0.15rem 0.6rem 0.35rem 0.6rem;
}
.recent-label {
	display: inline-flex;
	align-items: center;
	gap: 4px;
	font-size: 0.75rem;
	opacity: 0.62;
	margin-right: 2px;
}
.recent-chip {
	transition: transform 0.18s ease;
	&:hover {
		transform: translateY(-2px);
	}
}

/* ---------- 卡片 ---------- */
.cards-container {
	padding: 0 0.35rem;
}

.project-card {
	transition: transform 0.25s ease, box-shadow 0.25s ease;
	user-select: none;
	overflow: hidden;
	cursor: pointer;
	&:hover {
		transform: translateY(-4px);
		box-shadow: 0 12px 26px rgba(0, 0, 0, 0.3);
	}
}

.card-cover {
	position: relative;
	aspect-ratio: 16 / 9;
	overflow: hidden;
	background: rgba(0, 0, 0, 0.25);
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		opacity: 0.86;
		transition: transform 0.45s ease, opacity 0.3s ease;
	}
}
.project-card:hover .card-cover img {
	transform: scale(1.06);
	opacity: 1;
}

/* 图标模式：站点图标居中显示在白色徽章里，不再被拉伸成 16:9 封面 */
.card-cover.is-icon {
	display: grid;
	place-items: center;
}
.icon-badge {
	width: 64px;
	height: 64px;
	border-radius: 16px;
	background: #fff;
	display: grid;
	place-items: center;
	box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
	transition: transform 0.3s ease;
}
.icon-badge img {
	width: 40px;
	height: 40px;
	object-fit: contain;
	opacity: 1;
	transform: none;
}
.project-card:hover .card-cover.is-icon .icon-badge {
	transform: scale(1.06) rotate(-3deg);
}
.project-card:hover .card-cover.is-icon .icon-badge img {
	transform: none;
}

.cover-fallback {
	width: 100%;
	height: 100%;
	display: grid;
	place-items: center;
	font-size: 2rem;
	font-weight: 800;
	color: #fff;
	letter-spacing: 2px;
	text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}

/* 收藏星标 */
.fav-btn {
	position: absolute;
	top: 6px;
	right: 6px;
	width: 32px;
	height: 32px;
	border: none;
	border-radius: 50%;
	display: grid;
	place-items: center;
	background: rgba(20, 20, 24, 0.45);
	color: #fff;
	cursor: pointer;
	opacity: 0.88;
	backdrop-filter: blur(6px);
	transition: transform 0.18s ease, background 0.18s ease, color 0.18s ease;
	&:hover {
		transform: scale(1.12);
		background: rgba(20, 20, 24, 0.68);
		opacity: 1;
	}
	&.is-fav {
		color: #ffd54f;
	}
}

/* 搜索关键词高亮 */
.search-mark {
	background: rgba(255, 213, 79, 0.34);
	color: inherit;
	padding: 0 1px;
	border-radius: 4px;
}

/* 键盘 ↑↓ 选中的卡片 */
.project-card.active {
	outline: 2px solid var(--leleo-vcard-color);
	outline-offset: 3px;
	box-shadow: 0 12px 26px rgba(0, 0, 0, 0.35);
}

.fav-filter-chip {
	transition: background 0.2s ease;
	cursor: pointer;
}
.fav-filter-active {
	background: rgba(255, 213, 79, 0.22) !important;
	color: #ffd54f;
}

.card-title {
	font-size: 1rem !important;
	line-height: 1.3 !important;
	padding: 0.45rem 0.75rem 0.1rem !important;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.card-subtitle {
	font-size: 0.75rem !important;
	line-height: 1.35 !important;
	padding: 0 0.75rem 0.2rem !important;
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
	opacity: 0.72;
}

.card-actions {
	padding: 0 0.25rem 0.15rem 0.35rem !important;
	min-height: 0 !important;
	height: 2.6rem;
}

.card-go {
	font-size: 0.8rem !important;
	padding: 0 0.55rem !important;
	min-width: 0 !important;
	text-transform: none !important;
}

.card-text {
	font-size: 0.78rem;
	line-height: 1.5;
	white-space: pre-wrap;
	word-break: break-word;
}

/* ---------- 空状态 ---------- */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	text-align: center;
	padding: 3rem 1rem;
	opacity: 0.75;
	p {
		margin: 0 0 0.9rem;
		font-size: 0.9rem;
	}
}

/* ---------- 拖拽 ---------- */
.project-card.draggable {
	cursor: move;
}
.project-card.dragging {
	opacity: 0.5;
	transform: scale(0.96);
}
.project-card.drag-over {
	transform: scale(1.03);
	border: 2px dashed var(--leleo-vcard-color);
	box-shadow: 0 0 20px rgba(0, 0, 0, 0.3);
}

.delete-btn {
	opacity: 0.7;
	&:hover {
		opacity: 1;
		transform: scale(1.1);
		color: #ff5252 !important;
	}
}

.glass-list {
	background: transparent !important;
	backdrop-filter: blur(var(--leleo-blur));
	border-radius: 14px;
	color: var(--leleo-vcard-color);
	overflow: hidden;
}

@media (max-width: 960px) {
	.nav-right {
		padding: 0 0.2rem 5.5rem 0.2rem;
	}
	.typewriter-box {
		min-height: 96px;
	}
	.card-title {
		font-size: 0.9rem !important;
	}
	.section-count {
		display: none;
	}
}

@media (max-width: 600px) {
	.search-hint {
		display: none;
	}
	.engine-btn {
		font-size: 0.78rem;
		padding: 6px;
	}
	.search-card {
		padding: 2px 8px;
	}
}
</style>

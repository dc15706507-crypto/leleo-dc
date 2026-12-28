import homeright from '../src/components/hoemright.vue';
import typewriter from './components/typewriter.vue';
import tab1 from './components/tabs/tab1.vue';
import tab2 from './components/tabs/tab2.vue';
import tab3 from './components/tabs/tab3.vue';
import loader from './components/loader.vue';
import polarchart from './components/polarchart.vue';
import config from './config.js';
import { getCookie } from './utils/cookieUtils.js';
import { setMeta,getFormattedTime,getFormattedDate,dataConsole } from './utils/common.js';
import { commitConfigToGitHub } from './utils/githubApi.js';
import { useDisplay } from 'vuetify'

export default {
  components: {
    tab1,tab2,tab3,loader,homeright,typewriter,polarchart
  },
  setup() {
    const { xs,sm,md } = useDisplay();
    return { xs,sm,md };
  },
  data() {
    return {
      isloading:false,
      isClearScreen: false,
      formattedTime:"",
      formattedDate:"",
      configdata: config,
      dialog1: false,
      dialog2: false,
      isAdminMode: false,
      adminPasswordDialog: false,
      adminPasswordInput: '',
      passwordError: false,
      showExitAdminDialog: false,
      deleteProjectDialog: false,
      deletingProjectIndex: null,
      githubCommitDialog: false,
      githubToken: '', // 用户需要手动输入 Token
      showGitHubToken: false,
      githubCommitStatus: null, // null, 'loading', 'success', 'error'
      githubCommitError: '',
      changePasswordDialog: false,
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      passwordChangeError: '',
      saveSuccessDialog: false,
      saveMessage: '',
      saveMessageType: 'success',
      clockTimer: null,
      tagsDialog: false,
      editingTags: [],
      newTag: '',
      avatarEditDialog: false,
      newSiteTitle: '',
      newWelcomeTitle: '',
      typewriterEditDialog: false,
      editingTypewriterStrings: [],
      newTypewriterString: '',
      icpEditDialog: false,
      editingIcpText: '萌ICP备20260017号',
      editingIcpUrl: 'https://icp.gov.moe/?keyword=20260017',
      icpText: '萌ICP备20260017号',
      icpUrl: 'https://icp.gov.moe/?keyword=20260017',
      addProjectDialog: false,
      editingProjectIndex: null,
      newProject: {
        go: '',
        img: '/img/xmkp/default-cover.jpg',
        title: '',
        subtitle: '',
        text: '',
        url: '',
        show: false,
        icon: false
      },
      personalizedtags: null,
      videosrc: '',
      videosrcType: 'video/mp4',
      ismusicplayer: false,
      isPlaying:false,
      playlistIndex: 0,
      audioLoading: false,
      musicinfo: null,
      musicinfoLoading:false,
      lyrics:{},
      socialPlatformIcons: null,
      isExpanded: false,
      volume: 50,
      showVolumeSlider: false,
      memoDialog: false,
      memos: [],
      newMemo: '',
      stackicons:[
        {icon:"mdi-vuejs",color:"green", model: false,tip: 'vue'},
        {icon:"mdi-language-javascript",color:"#CAD300", model: false,tip: 'javascript'},
        {icon:"mdi-language-css3",color:"blue", model: false,tip: 'css'},
        {icon:"mdi-language-html5",color:"red", model: false,tip: 'html'},
        {icon:"$vuetify",color:"#1697F6", model: false,tip: 'vuetify'},
      ],
      projectcards:null,
      tab: null,
      tabs: [
        {
          icon: 'mdi-pencil-plus',
          text: '样式预览',
          value: 'tab-1',
          component: "tab1",
        },
        {
          icon: 'mdi-wallpaper',
          text: '背景预览',
          value: 'tab-2',
          component: "tab2",
        },
        {
          icon: 'mdi-music-circle-outline',
          text: '音乐播放',
          value: 'tab-3',
          component: "tab3",
        },
      ],

    };
  },
  async mounted() {
    if(import.meta.env.VITE_CONFIG){
      this.configdata = JSON.parse(import.meta.env.VITE_CONFIG);
    }
    // 使用深拷贝确保响应式，避免直接引用导致的响应式失效问题
    this.projectcards = JSON.parse(JSON.stringify(this.configdata.projectcards || []));
    this.socialPlatformIcons = this.configdata.socialPlatformIcons;
    this.personalizedtags = this.configdata.tags;
    this.loadMemos();
    // 初始化ICP信息
    if (this.configdata.icp) {
      this.icpText = this.configdata.icp.text || '萌ICP备20260017号';
      this.icpUrl = this.configdata.icp.url || 'https://icp.gov.moe/?keyword=20260017';
    } else {
      // 如果configdata中没有icp字段，使用默认值
      this.icpText = '萌ICP备20260017号';
      this.icpUrl = 'https://icp.gov.moe/?keyword=20260017';
    }
    this.isloading = true;
    let imageurl = "";
    this.dataConsole();
    this.setMeta(this.configdata.metaData.title,this.configdata.metaData.description,this.configdata.metaData.keywords,this.configdata.metaData.icon);
    
    imageurl = this.setMainProperty();

    // 只预加载首屏需要的图片（头像 + 前 8 张卡片），其余交给浏览器懒加载，
    // 避免首屏被几十张封面图拖慢（原来的做法最多会卡 5 秒的白屏）
    const loadImage = () => {
        const imageUrls = [
          this.configdata.avatar,
          ...(this.projectcards || []).slice(0, 8).map(item => item.img)
        ].filter(Boolean);
        return new Promise((resolve) => {
          const imagePromises = imageUrls.map((url) => {
            return new Promise((resolveImage) => {
                const imgs = new Image();
                imgs.src = url;
                imgs.onload = () => resolveImage();
                imgs.onerror = () => resolveImage();  // 图片加载失败也不阻塞页面
            });
          })

          // 设置超时机制：3 秒
          const timeoutPromise = new Promise((resolveTimeout) => {
            setTimeout(() => {
              resolveTimeout();
            }, 3000);
          });

          // 等待所有图片加载完成或超时
          Promise.race([Promise.all(imagePromises), timeoutPromise])
            .then(()=>{
              if(imageurl){
                const img = new Image();
                img.src = imageurl;
                img.onload = () => {resolve();};
                img.onerror = () => {resolve();};  // 背景图失败也不阻塞
              }else{
                const video = this.$refs.VdPlayer;
                if(video) {
                  video.onloadedmetadata = () => {
                    resolve();
                  };
                  video.onerror = () => {resolve()};
                } else {
                  resolve();
                }
              }
            })
            .catch(() => {
              // Promise.race 被拒绝时也要放行（关键修复！）
              resolve();
            });
        });
     };

    loadImage().then(() => {
        this.formattedTime =  this.getFormattedTime(new Date());
        this.formattedDate =  this.getFormattedDate(new Date());
        setTimeout(() => {
          this.isloading = false;
        }, "300");          
      }).catch((err) => {
        console.error('壁纸加载失败:', err);
        setTimeout(() => {
          this.isloading = false;
        }, "100");  
      });

      this.clockTimer = setInterval(() => {
        this.formattedTime =  this.getFormattedTime(new Date()) ;
      }, 1000);

      await this.getMusicInfo();  //获取音乐数据
      this.setupAudioListener();  //设置 ended 事件监听器，当歌曲播放结束时自动调用 nextTrack 方法。
      // 初始化音量
      if (this.audioPlayer) {
        this.audioPlayer.volume = this.volume / 100;
      }
  },

  beforeUnmount() {     //在组件销毁前移除事件监听器，防止内存泄漏。
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.$refs.audioPlayer) {
      this.$refs.audioPlayer.removeEventListener('ended', this.nextTrack);
    }
  },

  watch:{
    isClearScreen(val){
      if(!this.videosrc || !this.$refs.VdPlayer){
        return
      }
      if(val){
        this.$refs.VdPlayer.style.zIndex = 0; 
        this.$refs.VdPlayer.controls = true;
      }else{
        this.$refs.VdPlayer.style.zIndex = -100; 
        this.$refs.VdPlayer.controls = false;
      }
    },
    audioLoading(val){
      this.isPlaying = !val;
    }

  //若弹出框使得页面播放卡顿，可以先停止背景播放
  //   dialog1(val){
  //     if(val){
  //       this.$refs.VdPlayer.pause();
  //     }else{
  //       this.$refs.VdPlayer.play();
  //     }
  //  }
  },

  computed: {
    currentSong() {
      return (this.musicinfo || [])[this.playlistIndex] || null;
    },
    audioPlayer() {
      return this.$refs.audioPlayer;
    }
  },
  
  methods: {
    getCookie,setMeta,getFormattedTime,getFormattedDate,dataConsole,

    setMainProperty(){
      const root = document.documentElement;
      let leleodata = this.getCookie("leleodata");
      // cookie 里的个性化设置优先于 config.js
      const current = leleodata || this.configdata;
      root.style.setProperty('--leleo-welcomtitle-color', `${current.color.welcometitlecolor}`);
      root.style.setProperty('--leleo-vcard-color', `${current.color.themecolor}`);
      root.style.setProperty('--leleo-brightness', `${current.brightness}%`);
      root.style.setProperty('--leleo-blur', `${current.blur}px`);

      let leleodatabackground = this.getCookie("leleodatabackground");
      const isXs = this.$vuetify ? this.$vuetify.display.xs : window.innerWidth < 600;
      const savedBackground = leleodatabackground && (isXs ? leleodatabackground.mobile : leleodatabackground.pc)
        ? leleodatabackground
        : this.configdata.background;
      const target = isXs ? savedBackground.mobile : savedBackground.pc;
      if (!target || !target.datainfo) return '';

      if (target.type == "pic") {
        root.style.setProperty('--leleo-background-image-url', `url('${target.datainfo.url}')`);
        return target.datainfo.url;
      }

      this.setVideoSource(target.datainfo.url);
      return '';
    },

    // 根据扩展名给 <source> 正确的 MIME，否则 webm 壁纸在部分浏览器里无法播放
    setVideoSource(url){
      this.videosrc = url || '';
      this.videosrcType = /\.webm(\?|#|$)/i.test(url || '') ? 'video/webm' : 'video/mp4';
    },

    projectcardsShow(key){
      this.projectcards.forEach((item,index)=>{
        if(index!= key){
          item.show = false;
        }
      })
    },
    handleCancel(){
      this.dialog1 = false;
    },
    jump(url){
      window.open(url, '_blank').focus();
    },
    
    async getMusicInfo(){
      this.musicinfoLoading = true;
      try {
        const ids = Array.isArray(this.configdata.musicPlayer.id)
          ? this.configdata.musicPlayer.id
          : [this.configdata.musicPlayer.id];
        const fetches = ids.map(id =>
          fetch(`https://api.i-meto.com/meting/api?server=${this.configdata.musicPlayer.server}&type=${this.configdata.musicPlayer.type}&id=${id}`)
            .then(r => r.ok ? r.json() : [])
        );
        const results = await Promise.all(fetches);
        this.musicinfo = results.flat();
        this.musicinfoLoading = false;
      } catch (error) {
        console.error('请求失败:', error);
        this.musicinfo = [];
        this.musicinfoLoading = false;
      }
      
    },
    musicplayershow(val) {
        this.ismusicplayer = val;
    },

    setupAudioListener() {
      if (this.$refs.audioPlayer) {
        this.$refs.audioPlayer.addEventListener('ended', this.nextTrack);
      }
    },

    togglePlay() {
      const audio = this.audioPlayer;
      if (!audio || !this.currentSong) {
        this.notify('音乐暂不可用，请检查网络或音乐接口', 'info');
        return;
      }
      if (this.isPlaying) {
        audio.pause();
        this.isPlaying = false;
      } else {
        const playPromise = audio.play();
        if (playPromise && playPromise.catch) playPromise.catch(() => {});
        this.isPlaying = true;
      }
    },
    previousTrack() {
      if (!this.musicinfo || this.musicinfo.length === 0) return;
      this.playlistIndex = this.playlistIndex > 0 ? this.playlistIndex - 1 : this.musicinfo.length - 1;
      this.updateAudio();
    },
    nextTrack() {
      if (!this.musicinfo || this.musicinfo.length === 0) return;
      this.playlistIndex = this.playlistIndex < this.musicinfo.length - 1 ? this.playlistIndex + 1 : 0;
      this.updateAudio();
    },
    updateAudio() {
      if (!this.currentSong || !this.audioPlayer) return;
      this.audioPlayer.src = this.currentSong.url;
      if (this.$refs.audiotitle) this.$refs.audiotitle.innerText = this.currentSong.title;
      if (this.$refs.audioauthor) this.$refs.audioauthor.innerText = this.currentSong.author;
      // 保持音量设置
      this.audioPlayer.volume = this.volume / 100;
      this.isPlaying = true;
      const playPromise = this.audioPlayer.play();
      if (playPromise && playPromise.catch) playPromise.catch(() => {});
    },
    updateCurrentIndex(index) {
      this.playlistIndex = index;
      this.updateAudio();
    },
    updateIsPlaying(isPlaying) {
      this.isPlaying = isPlaying;
    },
    updateLyrics(lyrics){
      this.lyrics = lyrics;
    },
    // 监听等待事件（缓冲不足）
    onWaiting() {
      this.audioLoading = true;
    },
    // 监听可以播放事件（缓冲足够）
    onCanPlay() {
      this.audioLoading = false;
    },
    expandSwitch() {
      this.isExpanded = true;
    },
    collapseSwitch() {
      this.isExpanded = false;
    },
    toggleVolumeSlider() {
      this.showVolumeSlider = !this.showVolumeSlider;
    },
    updateVolume(value) {
      this.volume = value;
      if (this.audioPlayer) {
        this.audioPlayer.volume = value / 100;
      }
    },
    loadMemos() {
      try {
        const saved = localStorage.getItem('dc-memos');
        this.memos = saved ? JSON.parse(saved) : [];
      } catch (e) {
        console.error('读取备忘录失败:', e);
        this.memos = [];
      }
    },
    saveMemos() {
      try {
        localStorage.setItem('dc-memos', JSON.stringify(this.memos));
      } catch (e) {
        console.error('保存备忘录失败:', e);
      }
    },
    addMemo() {
      if (!this.newMemo || !this.newMemo.trim()) {
        return;
      }
      this.memos.unshift({
        id: Date.now(),
        text: this.newMemo.trim(),
        time: Date.now()
      });
      this.newMemo = '';
      this.saveMemos();
    },
    deleteMemo(index) {
      this.memos.splice(index, 1);
      this.saveMemos();
    },
    formatMemoTime(t) {
      const d = new Date(t);
      const p = n => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    },
    openTagsDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      // 深拷贝标签数组用于编辑
      this.editingTags = JSON.parse(JSON.stringify(this.personalizedtags || []));
      this.newTag = '';
      this.tagsDialog = true;
    },
    closeTagsDialog() {
      this.tagsDialog = false;
      this.editingTags = [];
      this.newTag = '';
    },
    addTag() {
      if (this.newTag && this.newTag.trim() !== '') {
        const trimmedTag = this.newTag.trim();
        // 检查是否已存在
        if (!this.editingTags.includes(trimmedTag)) {
          this.editingTags.push(trimmedTag);
          this.newTag = '';
        }
      }
    },
    deleteTag(index) {
      this.editingTags.splice(index, 1);
    },
    updateTag(index) {
      // 更新标签时去除空白
      if (this.editingTags[index]) {
        this.editingTags[index] = this.editingTags[index].trim();
        // 如果为空，删除该标签
        if (this.editingTags[index] === '') {
          this.deleteTag(index);
        }
      }
    },
    saveTags() {
      console.log('saveTags called', { isAdminMode: this.isAdminMode, editingTags: this.editingTags });
      
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      // 过滤空标签并保存
      this.personalizedtags = this.editingTags.filter(tag => tag && tag.trim() !== '');
      // 更新配置数据
      this.configdata.tags = this.personalizedtags;
      console.log('Tags saved successfully', { personalizedtags: this.personalizedtags, configdata: this.configdata.tags });
      this.closeTagsDialog();
      this.showSaveSuccessDialog('标签已更新，提交到 GitHub 后永久生效');
    },
    openAdminPasswordDialog() {
      // 如果已经是管理员模式，打开退出确认对话框
      if (this.isAdminMode) {
        this.showExitAdminDialog = true;
        return;
      }
      // 否则打开密码输入对话框
      this.adminPasswordInput = '';
      this.passwordError = false;
      this.adminPasswordDialog = true;
    },
    closeAdminPasswordDialog() {
      this.adminPasswordDialog = false;
      this.adminPasswordInput = '';
      this.passwordError = false;
    },
    // 把明文密码转成 SHA-256 十六进制串（配置里只保存哈希，不再保存明文）
    async sha256Hex(text) {
      try {
        const data = new TextEncoder().encode(String(text));
        const digest = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (e) {
        return null;
      }
    },
    // 兼容两种配置：新增的 adminPasswordHash，以及旧的明文 adminPassword
    async checkAdminPassword(input) {
      const value = String(input == null ? '' : input).trim();
      if (this.configdata.adminPasswordHash) {
        const hash = await this.sha256Hex(value);
        return !!hash && hash === this.configdata.adminPasswordHash;
      }
      return value === (this.configdata.adminPassword || 'admin');
    },
    async verifyAdminPassword() {
      const ok = await this.checkAdminPassword(this.adminPasswordInput);
      if (ok) {
        this.isAdminMode = true;
        this.passwordError = false;
        this.closeAdminPasswordDialog();
      } else {
        this.passwordError = true;
        this.adminPasswordInput = '';
      }
    },
    exitAdminMode() {
      this.isAdminMode = false;
      this.showExitAdminDialog = false;
    },
    closeExitAdminDialog() {
      this.showExitAdminDialog = false;
    },
    showAdminModeRequired() {
      this.openAdminPasswordDialog();
    },
    openAddProjectDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      // 重置编辑索引
      this.editingProjectIndex = null;
      // 重置表单
      this.newProject = {
        go: '',
        img: '/img/xmkp/default-cover.jpg',
        title: '',
        subtitle: '',
        text: '',
        url: '',
        show: false,
        icon: false
      };
      this.addProjectDialog = true;
    },
    openEditProjectDialog(index) {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      // 设置编辑索引
      this.editingProjectIndex = index;
      // 填充表单数据
      if (this.projectcards && this.projectcards[index]) {
        const project = this.projectcards[index];
        this.newProject = {
          go: project.go || '',
          img: project.img || '',
          title: project.title || '',
          subtitle: project.subtitle || '',
          text: project.text || '',
          url: project.url || '',
          show: project.show || false,
          icon: project.icon || false
        };
      }
      this.addProjectDialog = true;
    },
    closeAddProjectDialog() {
      this.addProjectDialog = false;
      // 重置编辑索引
      this.editingProjectIndex = null;
      // 重置表单
      this.newProject = {
        go: '',
        img: '/img/xmkp/default-cover.jpg',
        title: '',
        subtitle: '',
        text: '',
        url: '',
        show: false,
        icon: false
      };
      // 清除表单验证
      if (this.$refs.addProjectForm) {
        this.$refs.addProjectForm.resetValidation();
      }
    },
    saveProject() {
      console.log('saveProject called', { isAdminMode: this.isAdminMode, editingProjectIndex: this.editingProjectIndex, newProject: this.newProject });
      
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      // 手动验证必填字段
      if (!this.newProject.go || !this.newProject.go.trim()) {
        console.log('Validation failed: go is empty');
        return;
      }
      if (!this.newProject.img || !this.newProject.img.trim()) {
        console.log('Validation failed: img is empty');
        return;
      }
      if (!this.newProject.title || !this.newProject.title.trim()) {
        console.log('Validation failed: title is empty');
        return;
      }
      if (!this.newProject.subtitle || !this.newProject.subtitle.trim()) {
        console.log('Validation failed: subtitle is empty');
        return;
      }
      if (!this.newProject.text || !this.newProject.text.trim()) {
        console.log('Validation failed: text is empty');
        return;
      }
      if (!this.newProject.url || !this.newProject.url.trim()) {
        console.log('Validation failed: url is empty');
        return;
      }
      
      console.log('Validation passed, creating project');

      // 创建项目卡片对象
      const project = {
        go: this.newProject.go.trim(),
        img: this.newProject.img.trim(),
        title: this.newProject.title.trim(),
        subtitle: this.newProject.subtitle.trim(),
        text: this.newProject.text.trim(),
        url: this.newProject.url.trim(),
        show: this.newProject.show
      };
      if (this.newProject.icon) project.icon = true;

      if (this.editingProjectIndex !== null) {
        // 编辑模式：更新现有项目卡片
        if (this.projectcards && this.projectcards[this.editingProjectIndex] !== undefined) {
          // 使用 splice 方法更新，确保 Vue 3 能检测到变化
          this.projectcards.splice(this.editingProjectIndex, 1, project);
          // 同时更新 configdata，保持数据同步
          if (this.configdata.projectcards && this.configdata.projectcards[this.editingProjectIndex] !== undefined) {
            this.configdata.projectcards.splice(this.editingProjectIndex, 1, project);
          }
        }
      } else {
        // 添加模式：添加新项目卡片
        if (!this.projectcards) {
          this.projectcards = [];
        }
        if (!this.configdata.projectcards) {
          this.configdata.projectcards = [];
        }
        
        // 同时更新两个数组，保持数据同步
        this.projectcards.push(project);
        this.configdata.projectcards.push(project);
      }

      console.log('Project saved successfully', { projectcards: this.projectcards, configdata: this.configdata.projectcards });
      this.closeAddProjectDialog();
      this.showSaveSuccessDialog('站点已保存，提交到 GitHub 后永久生效');
    },
    handleDeleteProject(index) {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      // 打开删除确认对话框
      this.deletingProjectIndex = index;
      this.deleteProjectDialog = true;
    },
    confirmDeleteProject() {
      if (this.deletingProjectIndex !== null) {
        this.deleteProject(this.deletingProjectIndex);
        this.closeDeleteProjectDialog();
      }
    },
    closeDeleteProjectDialog() {
      this.deleteProjectDialog = false;
      this.deletingProjectIndex = null;
    },
    deleteProject(index) {
      if (this.projectcards && this.projectcards[index] !== undefined) {
        // 从项目卡片数组中删除
        this.projectcards.splice(index, 1);
        
        // 从配置数据中删除
        if (this.configdata.projectcards && this.configdata.projectcards[index] !== undefined) {
          this.configdata.projectcards.splice(index, 1);
        }
        
        console.log('Project deleted successfully', { projectcards: this.projectcards, configdata: this.configdata.projectcards });
      }
    },
    handleSwapProjectCards(sourceIndex, targetIndex) {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      if (!this.projectcards || sourceIndex === targetIndex || 
          sourceIndex < 0 || targetIndex < 0 ||
          sourceIndex >= this.projectcards.length || targetIndex >= this.projectcards.length) {
        return;
      }
      
      // 交换项目卡片位置 - 创建新数组确保 Vue 3 响应式更新
      const newProjectcards = [...this.projectcards];
      const temp = newProjectcards[sourceIndex];
      newProjectcards[sourceIndex] = newProjectcards[targetIndex];
      newProjectcards[targetIndex] = temp;
      
      // 替换整个数组以触发响应式更新
      this.projectcards = newProjectcards;
      
      // 同步更新配置数据
      if (this.configdata.projectcards) {
        const newConfigProjectcards = [...this.configdata.projectcards];
        const configTemp = newConfigProjectcards[sourceIndex];
        newConfigProjectcards[sourceIndex] = newConfigProjectcards[targetIndex];
        newConfigProjectcards[targetIndex] = configTemp;
        this.configdata.projectcards = newConfigProjectcards;
      }
      
      console.log('Project cards swapped successfully', { 
        sourceIndex, 
        targetIndex, 
        projectcards: this.projectcards, 
        configdata: this.configdata.projectcards 
      });
    },
    openGitHubCommitDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      // 清空 Token，要求用户每次手动输入
      this.githubToken = '';
      this.githubCommitStatus = null;
      this.githubCommitError = '';
      this.githubCommitDialog = true;
    },
    closeGitHubCommitDialog() {
      this.githubCommitDialog = false;
      this.githubToken = '';
      this.githubCommitStatus = null;
      this.githubCommitError = '';
    },
    async commitToGitHub() {
      if (!this.githubToken || !this.githubToken.trim()) {
        return;
      }
      
      this.githubCommitStatus = 'loading';
      this.githubCommitError = '';
      
      try {
        // 准备要提交的配置数据
        const configToCommit = {
          ...this.configdata,
          tags: this.personalizedtags || this.configdata.tags,
          projectcards: this.projectcards || this.configdata.projectcards
        };
        
        // 提交到 GitHub
        await commitConfigToGitHub(configToCommit, this.githubToken.trim());
        
        this.githubCommitStatus = 'success';
      } catch (error) {
        console.error('GitHub 提交失败:', error);
        this.githubCommitStatus = 'error';
        
        // 根据错误类型提供更详细的提示
        if (error.message && error.message.includes('Bad credentials')) {
          this.githubCommitError = 'Token 认证失败：请检查 Token 是否正确、是否已过期，或是否有 repo 权限。请重新生成 Token 并更新。';
        } else if (error.message && error.message.includes('CORS') || error.name === 'TypeError') {
          this.githubCommitError = 'CORS 错误：GitHub API 不允许直接从浏览器调用。请使用 Vercel Serverless Function 或其他后端服务作为代理。';
        } else {
          this.githubCommitError = error.message || '提交失败，请检查 Token 和网络连接';
        }
      }
    },
    openChangePasswordDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      this.currentPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
      this.passwordChangeError = '';
      this.changePasswordDialog = true;
    },
    closeChangePasswordDialog() {
      this.changePasswordDialog = false;
      this.currentPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
      this.passwordChangeError = '';
      if (this.$refs.changePasswordForm) {
        this.$refs.changePasswordForm.resetValidation();
      }
    },
    async changeAdminPassword() {
      // 手动验证字段
      if (!this.currentPassword || !this.currentPassword.trim()) {
        this.passwordChangeError = '请输入当前密码';
        return;
      }

      if (!this.newPassword || !this.newPassword.trim()) {
        this.passwordChangeError = '请输入新密码';
        return;
      }

      if (this.newPassword.trim().length < 4) {
        this.passwordChangeError = '新密码长度至少为4位';
        return;
      }

      if (!this.confirmPassword || !this.confirmPassword.trim()) {
        this.passwordChangeError = '请确认新密码';
        return;
      }

      // 验证当前密码（哈希或旧明文）
      const currentOk = await this.checkAdminPassword(this.currentPassword);
      if (!currentOk) {
        this.passwordChangeError = '当前密码错误';
        return;
      }

      // 验证新密码和确认密码是否一致
      if (this.newPassword.trim() !== this.confirmPassword.trim()) {
        this.passwordChangeError = '两次输入的密码不一致';
        return;
      }

      // 更新密码：只保存哈希，并移除可能残留的明文
      const hash = await this.sha256Hex(this.newPassword.trim());
      if (!hash) {
        this.passwordChangeError = '当前浏览器不支持加密，无法保存新密码';
        return;
      }
      this.configdata.adminPasswordHash = hash;
      delete this.configdata.adminPassword;
      // 同步到 cookie 无关的本地配置，避免刷新前继续用明文
      this.passwordChangeError = '';
      this.closeChangePasswordDialog();
      this.showSaveSuccessDialog('管理员密码已修改，提交到 GitHub 后永久生效');
    },
    showSaveSuccessDialog(message) {
      this.notify(message || '已保存到当前页面，别忘了用「提交到 GitHub」永久保存', 'success');
    },
    notify(message, type = 'success') {
      this.saveMessage = message;
      this.saveMessageType = type;
      this.saveSuccessDialog = true;
    },
    closeSaveSuccessDialog() {
      this.saveSuccessDialog = false;
    },
    openAvatarEditDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      this.newSiteTitle = this.configdata.metaData.title || '';
      this.newWelcomeTitle = this.configdata.welcometitle || '';
      this.avatarEditDialog = true;
    },
    handleTypewriterDoubleClick() {
      this.openTypewriterEditDialog();
    },
    closeAvatarEditDialog() {
      this.avatarEditDialog = false;
      this.newSiteTitle = '';
      this.newWelcomeTitle = '';
    },
    saveAvatarChanges() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      // 验证必填字段
      if (!this.newSiteTitle || !this.newSiteTitle.trim()) {
        alert('请输入站点标题');
        return;
      }
      if (!this.newWelcomeTitle || !this.newWelcomeTitle.trim()) {
        alert('请输入欢迎标题');
        return;
      }

      // 更新配置
      this.configdata.metaData.title = this.newSiteTitle.trim();
      this.configdata.welcometitle = this.newWelcomeTitle.trim();
      
      // 更新页面标题
      document.title = this.newSiteTitle.trim();

      this.closeAvatarEditDialog();
      this.showSaveSuccessDialog('标题已更新，提交到 GitHub 后永久生效');
    },
    openTypewriterEditDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      this.editingTypewriterStrings = JSON.parse(JSON.stringify(this.configdata.typeWriterStrings || []));
      this.newTypewriterString = '';
      this.typewriterEditDialog = true;
    },
    closeTypewriterEditDialog() {
      this.typewriterEditDialog = false;
      this.editingTypewriterStrings = [];
      this.newTypewriterString = '';
    },
    addTypewriterString() {
      if (!this.newTypewriterString || !this.newTypewriterString.trim()) {
        alert('请输入文字内容');
        return;
      }
      this.editingTypewriterStrings.push(this.newTypewriterString.trim());
      this.newTypewriterString = '';
    },
    deleteTypewriterString(index) {
      this.editingTypewriterStrings.splice(index, 1);
    },
    updateTypewriterString(index, value) {
      if (this.editingTypewriterStrings[index] !== undefined) {
        this.editingTypewriterStrings[index] = value;
      }
    },
    saveTypewriterChanges() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      if (this.editingTypewriterStrings.length === 0) {
        alert('至少需要一条文字');
        return;
      }

      // 更新配置
      this.configdata.typeWriterStrings = JSON.parse(JSON.stringify(this.editingTypewriterStrings));

      this.closeTypewriterEditDialog();
      this.showSaveSuccessDialog('打字机文案已更新，提交到 GitHub 后永久生效');
      
    },
    handleImageError(event) {
      // 图片加载失败时的处理
      console.warn('图片加载失败:', event.target.src);
      // 可以设置一个默认占位图片
      if (event.target.tagName === 'IMG') {
        event.target.style.display = 'none';
      }
    },
    openIcpEditDialog() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      this.editingIcpText = this.icpText;
      this.editingIcpUrl = this.icpUrl;
      this.icpEditDialog = true;
    },
    closeIcpEditDialog() {
      this.icpEditDialog = false;
      this.editingIcpText = '';
      this.editingIcpUrl = '';
    },
    saveIcp() {
      if (!this.isAdminMode) {
        this.showAdminModeRequired();
        return;
      }
      
      // 验证必填字段
      if (!this.editingIcpText || !this.editingIcpText.trim()) {
        alert('请输入备案号文本');
        return;
      }
      if (!this.editingIcpUrl || !this.editingIcpUrl.trim()) {
        alert('请输入备案号链接');
        return;
      }

      // 更新备案号信息
      this.icpText = this.editingIcpText.trim();
      this.icpUrl = this.editingIcpUrl.trim();
      
      // 更新配置数据
      if (!this.configdata.icp) {
        this.configdata.icp = {};
      }
      this.configdata.icp.text = this.icpText;
      this.configdata.icp.url = this.icpUrl;

      this.closeIcpEditDialog();
      this.showSaveSuccessDialog('备案信息已更新，提交到 GitHub 后永久生效');
    },
  }
};

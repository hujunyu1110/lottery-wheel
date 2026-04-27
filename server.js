const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

const DATA_FILE = path.join(__dirname, 'data/data.json');
const LOG_FILE = path.join(__dirname, 'data/log.json');

// 初始化奖品数据
function initData() {
    if (!fs.existsSync(DATA_FILE)) {
        const defaultData = {
            prizes: [
                {name: '一等奖', count: 1, weight: 5, color: '#FFEAAE'},
                {name: '二等奖', count: 3, weight: 10, color: '#D1FFB4'},
                {name: '三等奖', count: 10, weight: 20, color: '#B4FFFD'},
                {name: '四等奖', count: 20, weight: 30, color: '#FFD1B4'},
                {name: ' 谢谢惠顾', count: 999, weight: 100, color: '#7dd3fc'}
            ]
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 2));
    }
}

// 初始化抽奖记录
function initLog() {
    if (!fs.existsSync(LOG_FILE)) {
        fs.writeFileSync(LOG_FILE, JSON.stringify([], null, 2));
    }
}

// 读取记录
function getLog() {
    return JSON.parse(fs.readFileSync(LOG_FILE, 'utf8'));
}

// 写入记录
function addLog(prizeName) {
    const list = getLog();
    list.push({
        prize: prizeName,
        time: new Date().toLocaleString()
    });
    fs.writeFileSync(LOG_FILE, JSON.stringify(list, null, 2));
}

// 清空记录
function clearLog() {
    fs.writeFileSync(LOG_FILE, JSON.stringify([], null, 2));
}

// 前端转盘 - 只返回有库存
app.get('/api/prizes', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    const validPrizes = data.prizes.filter(p => p.count > 0);
    res.json(validPrizes);
});

// 后台管理 - 全部奖品
app.get('/api/admin/prizes', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    res.json(data.prizes);
});

// 保存奖品配置
app.post('/api/prizes', (req, res) => {
    const prizes = req.body;
    fs.writeFileSync(DATA_FILE, JSON.stringify({prizes}, null, 2));
    res.json({success: true});
});

// 抽奖核心接口 + 写入日志
app.post('/api/draw', (req, res) => {
    let data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    let prizes = data.prizes;

    const available = prizes.filter(p => p.count > 0);
    if (available.length === 0) {
        return res.json({success: false, msg: '奖品已全部抽完'});
    }

    const totalWeight = available.reduce((s, i) => s + i.weight, 0);
    let random = Math.random() * totalWeight;
    let winPrize = null;

    for (const item of available) {
        random -= item.weight;
        if (random <= 0) {
            winPrize = item;
            break;
        }
    }

    // 库存-1
    winPrize.count--;
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));

    // 保存抽奖记录
    addLog(winPrize.name);

    res.json({success: true, prize: winPrize});
});

// 获取抽奖记录
app.get('/api/log', (req, res) => {
    res.json(getLog());
});

// 清空记录接口
app.post('/api/clearLog', (req, res) => {
    clearLog();
    res.json({success: true});
});

// 路由
app.get('/', (req, res) => res.sendFile('pages/index.html', {root: __dirname}));
app.get('/admin', (req, res) => res.sendFile('pages/admin.html', {root: __dirname}));
app.get('/log', (req, res) => res.sendFile('pages/log.html', {root: __dirname}));

// 初始化
initData();
initLog();

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`
✅ 服务启动成功
🎡 抽奖首页: http://localhost:${PORT}
⚙️ 后台配置: http://localhost:${PORT}/admin
📜 抽奖记录: http://localhost:${PORT}/log
  `);
});
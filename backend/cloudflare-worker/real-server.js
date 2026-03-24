const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

// 初始化数据库文件
function initDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const initialData = {
      users: [],
      repairs: [],
      admins: [
        {
          id: 1,
          username: 'admin',
          password: 'admin123', // 测试用密码，实际环境应该使用加密
          name: '管理员'
        }
      ],
      notifications: [],
      news: [
        {
          id: 1,
          title: '平台正式上线',
          content: '城市公共设施服务平台正式上线，欢迎使用！',
          publish_date: new Date().toISOString().split('T')[0]
        },
        {
          id: 2,
          title: '报修流程优化',
          content: '我们优化了报修提交流程，现在更加便捷。',
          publish_date: new Date().toISOString().split('T')[0]
        }
      ]
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
    console.log('数据库文件初始化成功');
  } else {
    console.log('数据库文件已存在');
  }
}

// 读取数据库
function readDatabase() {
  if (fs.existsSync(DB_FILE)) {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  }
  return {
    users: [],
    repairs: [],
    admins: [],
    notifications: [],
    news: []
  };
}

// 写入数据库
function writeDatabase(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// 初始化数据库
initDatabase();

const server = http.createServer((req, res) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url}`);

  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // 处理 OPTIONS 请求
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // 健康检查
  if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      success: true,
      message: '服务正常运行',
      timestamp: new Date().toISOString()
    }));
    return;
  }

  // 注册接口
  if (req.url === '/api/register' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        console.log('注册数据:', data);

        if (!data.name || !data.phone || !data.password) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '请填写完整的注册信息'
          }));
          return;
        }

        // 读取数据库
        const db = readDatabase();

        // 检查用户是否已存在
        const existingUser = db.users.find(user => user.phone === data.phone);
        if (existingUser) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '该手机号已注册'
          }));
          return;
        }

        // 创建新用户
        const newUser = {
          id: db.users.length + 1,
          name: data.name,
          phone: data.phone,
          password: data.password, // 测试用，实际环境应该使用加密
          created_at: new Date().toISOString()
        };

        // 添加用户到数据库
        db.users.push(newUser);
        writeDatabase(db);

        // 返回注册成功信息
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: '注册成功',
          user: {
            id: newUser.id.toString(),
            name: newUser.name,
            phone: newUser.phone,
            created_at: newUser.created_at
          }
        }));
      } catch (error) {
        console.error('注册错误:', error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          message: '数据格式错误'
        }));
      }
    });
    return;
  }

  // 登录接口
  if (req.url === '/api/login' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk.toString());
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        console.log('登录数据:', data);

        if (!data.phone || !data.password) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '请填写完整的登录信息'
          }));
          return;
        }

        // 读取数据库
        const db = readDatabase();

        // 查询用户
        const user = db.users.find(user => user.phone === data.phone);
        if (!user) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '手机号或密码错误'
          }));
          return;
        }

        // 验证密码
        if (user.password !== data.password) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            message: '手机号或密码错误'
          }));
          return;
        }

        // 登录成功
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: '登录成功',
          token: 'test-token-' + Date.now(),
          user: {
            id: user.id.toString(),
            name: user.name,
            phone: user.phone,
            created_at: user.created_at
          }
        }));
      } catch (error) {
        console.error('登录错误:', error);
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: false,
          message: '数据格式错误'
        }));
      }
    });
    return;
  }

  // 404 处理
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({
    success: false,
    message: '接口不存在'
  }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n========================================`);
  console.log(`🚀 后端服务器启动成功！`);
  console.log(`========================================`);
  console.log(`📍 服务器地址: http://0.0.0.0:${PORT}`);
  console.log(`🧪 健康检查: http://127.0.0.1:${PORT}/api/health`);
  console.log(`📝 注册接口: http://127.0.0.1:${PORT}/api/register`);
  console.log(`🔐 登录接口: http://127.0.0.1:${PORT}/api/login`);
  console.log(`========================================`);
  console.log(`\n服务器正在运行...`);
  console.log(`按 Ctrl+C 停止服务器`);
});

// 错误处理
server.on('error', (error) => {
  console.error('服务器错误:', error);
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${PORT} 已被占用`);
    console.error('请检查是否有其他程序在使用该端口');
  }
});
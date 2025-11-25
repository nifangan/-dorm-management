# 宿舍管理系统

一个功能完善的宿舍管理系统，用于管理学生住宿信息、宿舍分配、公告发布和问题反馈等功能。

## 项目结构

```
dorm-management/
├── backend/          # 后端服务
│   └── server/       # 服务器代码
└── frontend/         # 前端界面
```

## 系统功能

### 1. 学生管理
- 学生信息的增删改查
- 支持批量导入导出学生数据
- 按条件筛选和搜索学生信息

### 2. 宿舍管理
- 宿舍信息的增删改查
- 宿舍容量管理
- 宿舍分配和入住情况查看

### 3. 公告管理
- 管理员发布系统公告
- 首页展示最新公告
- 支持公告的编辑和删除

### 4. 问题反馈
- 学生提交问题反馈
- 管理员查看和回复反馈
- 反馈状态跟踪和统计

### 5. 系统统计
- 宿舍总数和入住学生统计
- 反馈处理情况统计
- 数据可视化展示

## 技术栈

### 前端
- HTML5 + CSS3
- JavaScript
- Vue.js
- Font Awesome 图标

### 后端
- Node.js + Express.js
- MySQL 数据库
- JWT 身份认证
- RESTful API

## 安装和运行

### 前置条件
- Node.js 14+
- MySQL 8.0+

### 后端安装

1. 进入后端目录
```bash
cd backend/server
```

2. 安装依赖
```bash
npm install
```

3. 配置环境变量
创建 `.env` 文件，配置以下内容：
```
# 数据库连接信息
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=dorm_management

# JWT 密钥
JWT_SECRET=your_strong_jwt_secret_here

# 服务器端口
PORT=3000
```

4. 启动后端服务
```bash
npm start
```

### 前端安装

1. 进入前端目录
```bash
cd frontend
```

2. 安装 http-server（如果没有安装）
```bash
npm install -g http-server
```

3. 启动前端服务
```bash
http-server -p 8080
```

## 访问系统

1. 打开浏览器，访问 http://localhost:8080
2. 使用默认账号登录（首次启动时自动创建）
   - 管理员账号：admin/admin
   - 普通用户账号：user/user

## API 接口说明

### 认证相关
- POST `/api/login` - 用户登录

### 学生管理
- GET `/api/students` - 获取学生列表
- POST `/api/students` - 新增学生
- PUT `/api/students/:student_id` - 更新学生信息
- DELETE `/api/students/:student_id` - 删除学生
- DELETE `/api/students/batch` - 批量删除学生

### 宿舍管理
- GET `/api/dorms` - 获取宿舍列表
- POST `/api/dorms` - 新增宿舍
- PUT `/api/dorms/:id` - 更新宿舍信息
- DELETE `/api/dorms/:id` - 删除宿舍

### 公告管理
- GET `/api/notices` - 获取公告列表
- POST `/api/notices` - 创建公告
- PUT `/api/notices/:id` - 更新公告
- DELETE `/api/notices/:id` - 删除公告

### 反馈管理
- POST `/api/feedbacks` - 提交反馈
- GET `/api/feedbacks` - 获取用户反馈列表
- GET `/api/feedbacks/admin` - 管理员获取所有反馈
- PUT `/api/feedbacks/:id/reply` - 管理员回复反馈
- GET `/api/feedbacks/stats` - 获取反馈统计数据

## 项目特点

1. **响应式设计** - 适配不同设备屏幕
2. **实时数据更新** - 定时刷新重要数据
3. **权限管理** - 区分管理员和普通用户权限
4. **错误处理** - 完善的错误提示和异常处理
5. **用户友好** - 简洁直观的操作界面

## 注意事项

1. 首次运行时系统会自动创建必要的数据表
2. 确保MySQL服务正在运行且配置正确
3. 生产环境部署时请修改JWT密钥和数据库密码
4. 上传的文件存储在 `uploads` 目录，请确保有写入权限

## License

MIT

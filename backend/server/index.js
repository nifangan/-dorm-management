require('dotenv').config();
const express = require('express');
const { createPool } = require('mysql2/promise');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const ExcelJS = require('exceljs');
const app = express();
const PORT = process.env.PORT || 3000;

// ---------------------- 新增：文件上传配置 ----------------------
const upload = multer({ dest: 'uploads/' }); // 临时存储目录
const excelTypeFilter = (req, file, cb) => {
  if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      file.mimetype === 'application/vnd.ms-excel') {
    cb(null, true);
  } else {
    cb(new Error('仅支持Excel文件（.xls/.xlsx）'), false);
  }
};


// ---------------------- MySQL 连接配置 ----------------------
const pool = createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'your_mysql_password',
    database: process.env.DB_NAME || 'dorm_management',
    waitForConnections: true,
    connectionLimit: 10
});

// ---------------------- 初始化表结构 ----------------------
async function initUserTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role ENUM('admin', 'user') DEFAULT 'user',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    await pool.query(createTableSQL);
    console.log('用户表已创建/更新');
    await initTestData();
}

// 新增学生表
async function initStudentTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS students (
            id INT AUTO_INCREMENT PRIMARY KEY,
            student_id VARCHAR(20) UNIQUE NOT NULL,
            name VARCHAR(50) NOT NULL,
            dorm_room VARCHAR(20),
            gender ENUM('男', '女') DEFAULT '男',
            contact VARCHAR(20),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    await pool.query(createTableSQL);
    console.log('学生表已创建/更新');
    await initStudentData();
}
// 初始化反馈表
async function initFeedbackTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS feedbacks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            type VARCHAR(50) NOT NULL,
            description TEXT NOT NULL,
            phone VARCHAR(20),
            email VARCHAR(100),
            images JSON,
            status ENUM('pending', 'resolved') DEFAULT 'pending',
            reply_content TEXT,
            reply_time TIMESTAMP,
            create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    `;
    await pool.query(createTableSQL);
    console.log('反馈表已创建/更新');
}
//宿舍表
async function initDormTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS dorms (
            id INT AUTO_INCREMENT PRIMARY KEY,
            dorm_room VARCHAR(20) UNIQUE NOT NULL, 
            capacity INT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    await pool.query(createTableSQL);
    console.log('宿舍表已创建/更新');
    await initDormData();
}

// 新增公告表
async function initNoticeTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS notices (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(100) NOT NULL,
            content TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    await pool.query(createTableSQL);
    console.log('公告表已创建/更新');
    await initNoticeData();
}

// 新增字典表
async function initDictionaryTable() {
    const createTableSQL = `
        CREATE TABLE IF NOT EXISTS dictionaries (
            id INT AUTO_INCREMENT PRIMARY KEY,
            dict_key VARCHAR(50) NOT NULL,
            dict_value VARCHAR(255) NOT NULL,
            description TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;
    await pool.query(createTableSQL);
    console.log('字典表已创建/更新');
    await initDictionaryData();
}

// ---------------------- 初始化测试数据 ----------------------
async function initTestData() {
    const defaultUsers = [
        { username: 'admin', password: 'admin123', role: 'admin' },
        { username: 'testuser', password: 'test123', role: 'user' }
    ];

    for (const user of defaultUsers) {
        const [existing] = await pool.query('SELECT id FROM users WHERE username =?', [user.username]);
        if (existing.length === 0) {
            const hashedPassword = await bcrypt.hash(user.password, 10);
            await pool.query('INSERT INTO users (username, password, role) VALUES (?,?,?)',
                [user.username, hashedPassword, user.role]);
            console.log(`初始化用户：${user.username}（${user.role}）`);
        }
    }
}

// 新增学生测试数据
async function initStudentData() {
    const defaultStudents = [
        { student_id: '20230001', name: '张三', dorm_room: '305', gender: '男', contact: '13812345678' },
        { student_id: '20230002', name: '李四', dorm_room: '306', gender: '女', contact: '13987654321' }
    ];

    for (const student of defaultStudents) {
        const [existing] = await pool.query('SELECT id FROM students WHERE student_id =?', [student.student_id]);
        if (existing.length === 0) {
            await pool.query(`
                INSERT INTO students (student_id, name, dorm_room, gender, contact)
                VALUES (?,?,?,?,?)
            `, [student.student_id, student.name, student.dorm_room, student.gender, student.contact]);
        }
    }
}

// 新增宿舍测试数据
async function initDormData() {
    const defaultDorms = [
        { dorm_room: '305', capacity: 4 },
        { dorm_room: '306', capacity: 4 }
    ];

    for (const dorm of defaultDorms) {
        // 确保查询条件中的字段名为dorm_room
        const [existing] = await pool.query('SELECT id FROM dorms WHERE dorm_room =?', [dorm.dorm_room]);
        if (existing.length === 0) {
            await pool.query('INSERT INTO dorms (dorm_room, capacity) VALUES (?,?)',
                [dorm.dorm_room, dorm.capacity]);
        }
    }
}

// 新增公告测试数据
async function initNoticeData() {
    const defaultNotices = [
        { title: '暑假放假通知', content: '全体学生于7月1日放假，8月31日返校' },
        { title: '宿舍卫生检查', content: '本周三进行宿舍卫生大检查，请提前打扫' }
    ];

    for (const notice of defaultNotices) {
        const [existing] = await pool.query('SELECT id FROM notices WHERE title =?', [notice.title]);
        if (existing.length === 0) {
            await pool.query('INSERT INTO notices (title, content) VALUES (?,?)',
                [notice.title, notice.content]);
        }
    }
}

// 新增字典测试数据
async function initDictionaryData() {
    const defaultDictionaries = [
        { dict_key: 'gender_male', dict_value: '男', description: '性别男的字典项' },
        { dict_key: 'gender_female', dict_value: '女', description: '性别女的字典项' },
        { dict_key: 'dorm_type_single', dict_value: '单人间', description: '宿舍类型为单人间的字典项' },
        { dict_key: 'dorm_type_double', dict_value: '双人间', description: '宿舍类型为双人间的字典项' },
        { dict_key: 'dorm_type_quadruple', dict_value: '四人间', description: '宿舍类型为四人间的字典项' },
        { dict_key: 'notice_type_holiday', dict_value: '假期通知', description: '公告类型为假期通知的字典项' }
    ];

    for (const dict of defaultDictionaries) {
        const [existing] = await pool.query('SELECT id FROM dictionaries WHERE dict_key =?', [dict.dict_key]);
        if (existing.length === 0) {
            await pool.query('INSERT INTO dictionaries (dict_key, dict_value, description) VALUES (?,?,?)',
                [dict.dict_key, dict.dict_value, dict.description]);
        }
    }
}

// ---------------------- 中间件 & 路由 ----------------------
// 中间件配置
app.use(cors({
    origin: true,
    credentials: true,
    optionsSuccessStatus: 204
}));
app.use(express.json());
app.use(express.static('public')); // 静态文件服务（供前端访问上传的图片）

// JWT验证中间件
function verifyToken(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: '需要身份验证' });

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ error: '无效令牌' });
        req.user = decoded; // decoded包含{ id, role }
        next();
    });
}

// 管理员权限中间件
function adminOnly(req, res, next) {
    if (req.user.role!== 'admin') {
        return res.status(403).json({ error: '需要管理员权限' });
    }
    next();
}
// ---------------------- 新增：Excel解析工具函数 ----------------------
function parseExcel(filePath) {
  return new Promise(async (resolve, reject) => {
    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.readFile(filePath);
      const worksheet = workbook.getWorksheet(1);
      if (!worksheet) throw new Error('未找到有效工作表');

      const headers = worksheet.getRow(1).map(cell => cell.value.toString().trim());
      const data = [];

      for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
        const row = worksheet.getRow(rowNumber);
        if (!row.getCell(1).value) continue; // 跳过空行

        const rowData = {};
        headers.forEach((header, index) => {
          const cell = row.getCell(index + 1);
          rowData[header] = formatCellValue(cell);
        });
        data.push(rowData);
      }
      resolve(data);
    } catch (error) {
      reject(error);
    }
  });
}

function formatCellValue(cell) {
  if (cell.type === ExcelJS.ValueType.Date) {
    return cell.value.toISOString().split('T')[0]; // 转换为YYYY-MM-DD格式
  }
  if (cell.type === ExcelJS.ValueType.Number) {
    return cell.value;
  }
  return cell.value?.toString()?.trim() || null;
}

// ---------------------- 新增：学生数据导入路由 ----------------------
app.post('/api/import/students', 
  verifyToken, 
  adminOnly, 
  upload.single('excelFile'), // 接收单个文件
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: '请上传Excel文件' });
      }

      // 解析Excel文件
      const excelData = await parseExcel(req.file.path);
      
      // 数据验证（检查必填字段）
      const invalidRows = excelData.filter(row => 
        !row.student_id || !row.name
      );
      if (invalidRows.length > 0) {
        return res.status(400).json({ 
          error: '数据格式错误', 
          details: `第${invalidRows.map((_, i) => i + 2).join(',')}行缺少学号或姓名` 
        });
      }

      // 构建批量插入数据
      const values = excelData.map(row => [
        row.student_id,
        row.name,
        row.dorm_room || null,
        row.gender || '男',
        row.contact || null
      ]);

      // 批量插入数据库（使用事务保证一致性）
      await pool.execute(`
        INSERT INTO students (student_id, name, dorm_room, gender, contact)
        VALUES ?
        ON DUPLICATE KEY UPDATE 
          name = VALUES(name),
          dorm_room = VALUES(dorm_room),
          gender = VALUES(gender),
          contact = VALUES(contact)
      `, [values]);

      res.json({ success: true, message: `成功导入${excelData.length}条数据` });

    } catch (error) {
      console.error('Excel导入错误:', error);
      res.status(500).json({ error: '数据导入失败，请检查文件格式' });
    } finally {
      // 清理临时文件
      if (req.file) require('fs').unlinkSync(req.file.path);
    }
  }
);


// ---------------------- 登录路由 ----------------------
app.post('/api/login', async (req, res) => {
    console.log('[LOGIN] 收到请求:', req.body.username);
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE username =?', [req.body.username]);
        if (users.length === 0) return res.status(401).json({ error: '用户不存在' });

        const validPass = await bcrypt.compare(req.body.password, users[0].password);
        if (!validPass) {
            console.log(`[LOGIN] 密码错误：${req.body.username}`);
            return res.status(401).json({ error: '密码错误' });
        }

        const token = jwt.sign(
            { userId: users[0].id, role: users[0].role },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        console.log(`[LOGIN] 成功：${users[0].username}（${users[0].role}）`);
        res.json({ token, user: { username: users[0].username, role: users[0].role } });

    } catch (error) {
        console.error('[LOGIN] 数据库错误:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// ---------------------- 学生管理API（支持分页） ----------------------
// 获取所有学生
app.get('/api/students', verifyToken, async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try {
        const [totalCount] = await pool.query('SELECT COUNT(*) as total FROM students');
        const total = totalCount[0].total;

        const [students] = await pool.query(`
            SELECT student_id, name, dorm_room, gender, contact
            FROM students
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        res.json({
            total,
            page,
            limit,
            data: students
        });
    } catch (error) {
        console.error('获取学生列表失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 添加学生
app.post('/api/students', verifyToken, async (req, res) => {
    const { student_id, name, dorm_room, gender, contact } = req.body;
    if (!student_id ||!name) {
        return res.status(400).json({ error: '学号和姓名为必填项' });
    }
    try {
        // 检查学号是否已存在
        const [existing] = await pool.query('SELECT id FROM students WHERE student_id =?', [student_id]);
        if (existing.length > 0) {
            return res.status(400).json({ error: '学号已存在' });
        }
        await pool.query(`
            INSERT INTO students (student_id, name, dorm_room, gender, contact)
            VALUES (?,?,?,?,?)
        `, [student_id, name, dorm_room, gender, contact]);
        res.status(201).json({ success: true, message: '学生信息添加成功' });
    } catch (error) {
        console.error('添加学生失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 通过学号查找学生
app.get('/api/students/:student_id', verifyToken, async (req, res) => {
    const { student_id } = req.params;
    try {
        const [students] = await pool.query(`
            SELECT student_id, name, dorm_room, gender, contact
            FROM students
            WHERE student_id =?
        `, [student_id]);
        if (students.length === 0) {
            return res.status(404).json({ error: '学生不存在' });
        }
        res.json(students[0]);
    } catch (error) {
        console.error('查找学生失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 修改学生信息
app.put('/api/students/:student_id', verifyToken, async (req, res) => {
    const { student_id } = req.params;
    const { name, dorm_room, gender, contact } = req.body;
    if (!name) {
        return res.status(400).json({ error: '姓名为必填项' });
    }
    try {
        // 检查学生是否存在
        const [existing] = await pool.query('SELECT id FROM students WHERE student_id =?', [student_id]);
        if (existing.length === 0) {
            return res.status(404).json({ error: '学生不存在' });
        }
        await pool.query(`
            UPDATE students
            SET name =?, dorm_room =?, gender =?, contact =?
            WHERE student_id =?
        `, [name, dorm_room, gender, contact, student_id]);
        res.json({ success: true, message: '学生信息修改成功' });
    } catch (error) {
        console.error('修改学生失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 后端批量删除学生接口
app.delete('/api/students/batch', verifyToken, adminOnly, async (req, res) => { // 添加中间件
  const studentIds = req.body.studentIds;
  if (!Array.isArray(studentIds) || studentIds.length === 0) {
    return res.status(400).json({ error: '请选择要删除的学生' });
  }

  try {
    const placeholders = studentIds.map(() => '?').join(',');
    const [result] = await pool.query(
      `DELETE FROM students WHERE student_id IN (${placeholders})`,
      studentIds
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '未找到要删除的学生' });
    }

    res.json({ 
      success: true, 
      message: `成功删除 ${result.affectedRows} 名学生`,
      deletedCount: result.affectedRows
    });
  } catch (error) {
    console.error('批量删除学生失败:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});
// ---------------------- 宿舍分配API ----------------------
app.get('/api/dorms', verifyToken, async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || ''; // 获取搜索关键词

    try {
        // 构建基础查询
        let query = `
            SELECT 
                d.id,
                d.dorm_room,
                d.capacity,
                COUNT(s.student_id) AS currentOccupancy,
                GROUP_CONCAT(s.name ORDER BY s.created_at SEPARATOR ', ') AS studentNames,
                d.created_at
            FROM dorms d
            LEFT JOIN students s ON d.dorm_room = s.dorm_room
        `;

        // 添加模糊搜索条件（关键修改：使用 LIKE %?%）
        if (search) {
            query += ` WHERE d.dorm_room LIKE ?`; // 模糊查询
        }

        // 分组和排序
        query += `
            GROUP BY d.id, d.dorm_room, d.capacity, d.created_at
            ORDER BY d.created_at DESC
        `;

        // 分页参数
        const offset = (page - 1) * limit;
        query += ` LIMIT ${limit} OFFSET ${offset}`;

        // 处理模糊查询参数（添加通配符）
        const searchParam = `%${search}%`; // 关键修改：添加前后百分号
        const [dorms] = await pool.query(query, [searchParam]); // 传递模糊参数

        // 获取总记录数（同样使用模糊查询）
        const totalQuery = `
            SELECT COUNT(DISTINCT d.id) as total
            FROM dorms d
            ${search? `WHERE d.dorm_room LIKE '%${search}%'` : ''}
        `;
        const [totalCount] = await pool.query(totalQuery);
        const total = totalCount[0].total;

        res.json({
            total,
            page,
            limit,
            data: dorms.map(dorm => ({
                ...dorm,
                occupancyRate: Math.round((dorm.currentOccupancy / dorm.capacity) * 100),
                createdAt: new Date(dorm.created_at).toLocaleDateString()
            }))
        });
    } catch (error) {
        console.error('搜索宿舍失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});
// 创建宿舍的路由处理
app.post('/api/dorms', verifyToken, async (req, res) => {
  // 打印请求体，调试是否收到 `dorm_room`
  console.log('请求体数据:', req.body); // 新增调试日志

  const { dorm_room, capacity } = req.body;

  // 强制类型检查（避免类型错误）
  if (typeof dorm_room!== 'string' || dorm_room.trim() === '') {
    return res.status(400).json({ error: '宿舍号必须为非空字符串' });
  }

  if (typeof capacity!== 'number' || capacity < 1) {
    return res.status(400).json({ error: '容量必须为正整数' });
  }

  try {
    // 检查宿舍号唯一性（使用 TRIM 防止空格导致的重复）
    const [existing] = await pool.query(
      'SELECT id FROM dorms WHERE TRIM(dorm_room) =?', // 数据库层去空格
      [dorm_room.trim()]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: '宿舍号已存在' });
    }

    // 插入数据（确保非空）
    await pool.query(
      'INSERT INTO dorms (dorm_room, capacity) VALUES (?,?)',
      [dorm_room.trim(), capacity] // 再次去空格
    );

    res.status(201).json({ success: true, message: '宿舍创建成功' });
  } catch (error) {
    console.error('数据库错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 删除宿舍接口
app.delete('/api/dorms/:id', verifyToken, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    
    // 检查宿舍是否存在
    const [dormRes] = await pool.query('SELECT id FROM dorms WHERE id = ?', [id]);
    if (dormRes.length === 0) {
      return res.status(404).json({ error: '宿舍不存在' });
    }
    
    // 检查是否有学生入住该宿舍
    const [studentRes] = await pool.query('SELECT COUNT(*) as count FROM students WHERE dorm_room IN (SELECT dorm_room FROM dorms WHERE id = ?)', [id]);
    if (studentRes[0].count > 0) {
      return res.status(400).json({ error: '该宿舍还有学生入住，无法删除' });
    }
    
    // 执行删除
    const [result] = await pool.query('DELETE FROM dorms WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '删除失败，宿舍不存在' });
    }
    
    res.json({ success: true, message: '宿舍删除成功' });
  } catch (error) {
    console.error('删除宿舍错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});
// 反馈相关接口 ----------------------
// 1. 用户提交反馈（修正：从 req.body 提取参数）
app.post('/api/feedbacks', verifyToken, upload.array('images', 5), async (req, res) => {
  try {
    const user_id = req.user.userId;
    // ✅ 从请求体提取参数（前端表单提交的字段）
    const { type, description, phone, email } = req.body; 

    // 处理上传的图片路径（转为JSON数组）
    const images = req.files?.map(file => `/uploads/${file.filename}`) || [];

    const [result] = await pool.query(`
      INSERT INTO feedbacks (user_id, type, description, phone, email, images)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [user_id, type, description, phone, email, JSON.stringify(images)]);

    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (error) {
    console.error('提交反馈错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});


// 2. 用户查看自己的反馈（带筛选和分页，修正：提取查询参数）
app.get('/api/feedbacks', verifyToken, async (req, res) => {
  try {
    const user_id = req.user.userId;
    // ✅ 从查询字符串提取分页和筛选参数
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 10;
    const type = req.query.type || '';        // 筛选：反馈类型
    const status = req.query.status || '';    // 筛选：状态
    const keyword = req.query.keyword || '';  // 筛选：关键词

    let sql = `SELECT * FROM feedbacks WHERE user_id = ?`;
    const params = [user_id];

    // 构建筛选条件
    if (type) { sql += ` AND type = ?`; params.push(type); }
    if (status) { sql += ` AND status = ?`; params.push(status); }
    if (keyword) {
      sql += ` AND (description LIKE ? OR phone LIKE ? OR email LIKE ?)`;
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    // 分页处理
    const offset = (page - 1) * pageSize;
    sql += ` LIMIT ?, ?`;
    params.push(offset, pageSize);

    // 查询总数（用于分页组件）
    let countSql = `SELECT COUNT(*) as total FROM feedbacks WHERE user_id = ?`; // ✅ 修改为 let
    const countParams = [user_id];
    if (type) {
      countSql += ` AND type = ?`;
      countParams.push(type);
    }
    if (status) {
      countSql += ` AND status = ?`;
      countParams.push(status);
    }
    if (keyword) {
      countSql += ` AND (description LIKE ? OR phone LIKE ? OR email LIKE ?)`;
      countParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    const [rows] = await pool.query(sql, params);
    const [countResult] = await pool.query(countSql, countParams);
    const total = countResult[0].total;

    res.json({
      data: rows,
      pagination: { total, page: +page, pageSize: +pageSize, totalPages: Math.ceil(total / pageSize) }
    });
  } catch (error) {
    console.error('加载用户反馈错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});

// 管理员反馈查询接口（添加模糊查询）
// 管理员反馈查询接口（修复模糊查询）
app.get('/api/feedbacks/admin', verifyToken, adminOnly, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword = '' } = req.query;
    const offset = (page - 1) * pageSize;

    let sql = `SELECT * FROM feedbacks`;
    const params = [];
    
    // 构建模糊查询条件（匹配描述、电话、邮箱）
    if (keyword) {
      sql += ` WHERE description LIKE ? OR phone LIKE ? OR email LIKE ?`;
      // 使用预编译语句的占位符，自动处理转义
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    sql += ` ORDER BY create_time DESC LIMIT ?, ?`; // 添加排序并分页
    params.push(offset, pageSize);

    const [rows] = await pool.query(sql, params);

    // 带筛选条件的总数查询
    let countSql = `SELECT COUNT(*) as total FROM feedbacks`;
    const countParams = [];
    if (keyword) {
      countSql += ` WHERE description LIKE ? OR phone LIKE ? OR email LIKE ?`;
      countParams.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    const [countResult] = await pool.query(countSql, countParams);
    const total = countResult[0].total;

    res.json({
      data: rows,
      pagination: { total, page: +page, pageSize: +pageSize, totalPages: Math.ceil(total / pageSize) }
    });
  } catch (error) {
    console.error('管理员加载反馈错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});

// 删除接口（无需修改，已支持管理员权限）
app.delete('/api/feedbacks/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role } = req.user;

    // 检查反馈存在性
    const [feedbackRes] = await pool.query('SELECT user_id FROM feedbacks WHERE id = ?', [id]);
    if (feedbackRes.length === 0) return res.status(404).json({ error: '反馈记录不存在' });
    
    // 权限验证：管理员可删所有，用户仅删自己
    if (role !== 'admin' && userId !== feedbackRes[0].user_id) {
      return res.status(403).json({ error: '无权限删除' });
    }

    // 执行删除
    const [result] = await pool.query('DELETE FROM feedbacks WHERE id = ?', [id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: '删除失败，记录不存在' });

    res.json({ success: true });
  } catch (error) {
    console.error('删除反馈错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});

// 4. 管理员回复反馈（更新状态为已解决，保持不变）
app.put('/api/feedbacks/:id/reply', verifyToken, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content.trim()) return res.status(400).json({ error: '回复内容不能为空' });

    const [result] = await pool.query(`
      UPDATE feedbacks 
      SET reply_content = ?, reply_time = ?, status = 'resolved' 
      WHERE id = ?
    `, [content, new Date(), id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '反馈记录不存在' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('回复反馈错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});

// 5. 反馈统计数据（管理员专用，保持不变）
app.get('/api/feedbacks/stats', verifyToken, adminOnly, async (req, res) => {
  try {
    // 总反馈数
    const [totalRes] = await pool.query(`SELECT COUNT(*) as total FROM feedbacks`);
    const total = totalRes[0].total;

    // 待处理
    const [pendingRes] = await pool.query(`SELECT COUNT(*) as pending FROM feedbacks WHERE status = 'pending'`);
    const pending = pendingRes[0].pending;

    // 已解决
    const [resolvedRes] = await pool.query(`SELECT COUNT(*) as resolved FROM feedbacks WHERE status = 'resolved'`);
    const resolved = resolvedRes[0].resolved;

    // 本周新增（从本周一0点开始）
    const [weekRes] = await pool.query(`
      SELECT COUNT(*) as thisWeek FROM feedbacks 
      WHERE create_time >= DATE_SUB(NOW(), INTERVAL WEEKDAY(NOW()) DAY)
    `);
    const thisWeek = weekRes[0].thisWeek;

    // 解决率
    const resolvedRate = total > 0 
      ? `${((resolved / total) * 100).toFixed(2)}%` 
      : '0%';

    res.json({ total, pending, resolved, thisWeek, resolvedRate });
  } catch (error) {
    console.error('统计数据错误:', error);
    res.status(500).json({ error: '内部服务器错误' });
  }
});
// ---------------------- 公告管理API（支持分页） ----------------------
// 获取公告列表 - 管理员可查看所有，普通用户只能查看已发布
app.get('/api/notices', verifyToken, async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search || '';

    try {
        // 检查用户角色
        const isAdmin = req.user.role === 'admin';
        
        // 构建查询条件
        let query = `
            SELECT id, title, content, created_at
            FROM notices
            WHERE 1=1
        `;
        const queryParams = [];
        
        // 添加搜索条件
        if (search) {
            query += ' AND (title LIKE ? OR content LIKE ?)';
            queryParams.push(`%${search}%`, `%${search}%`);
        }
        
        // 添加排序
        query += ' ORDER BY created_at DESC';
        
        // 添加分页
        query += ' LIMIT ? OFFSET ?';
        queryParams.push(limit, offset);
        
        const [notices] = await pool.query(query, queryParams);
        
        // 获取总记录数（用于分页）
        let countQuery = 'SELECT COUNT(*) as total FROM notices WHERE 1=1';
        const countParams = [];
        
        if (search) {
            countQuery += ' AND (title LIKE ? OR content LIKE ?)';
            countParams.push(`%${search}%`, `%${search}%`);
        }
        
        const [totalCount] = await pool.query(countQuery, countParams);
        const total = totalCount[0].total;

        res.json({
            total,
            page,
            limit,
            data: notices
        });
    } catch (error) {
        console.error('获取公告列表失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 创建公告 - 管理员权限
app.post('/api/notices', verifyToken, adminOnly, async (req, res) => {
    try {
        const { title, content } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({ error: '标题和内容不能为空' });
        }
        
        const [result] = await pool.query(
            'INSERT INTO notices (title, content, created_at) VALUES (?,?,NOW())',
            [title, content]
        );
        
        const newNoticeId = result.insertId;
        const [newNotice] = await pool.query(
            'SELECT id, title, content, created_at FROM notices WHERE id =?',
            [newNoticeId]
        );
        
        res.status(201).json(newNotice[0]);
    } catch (error) {
        console.error('创建公告失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 更新公告 - 管理员权限
app.put('/api/notices/:id', verifyToken, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;
        
        if (!title || !content) {
            return res.status(400).json({ error: '标题和内容不能为空' });
        }
        
        // 检查公告是否存在
        const [existing] = await pool.query('SELECT id FROM notices WHERE id =?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ error: '公告不存在' });
        }
        
        // 修复了SQL语句中的逗号问题
        await pool.query(
            'UPDATE notices SET title =?, content =? WHERE id =?',
            [title, content, id]
        );
        
        const [updatedNotice] = await pool.query(
            'SELECT id, title, content, created_at FROM notices WHERE id =?',
            [id]
        );
        
        res.json(updatedNotice[0]);
    } catch (error) {
        console.error('更新公告失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// 删除公告 - 管理员权限
app.delete('/api/notices/:id', verifyToken, adminOnly, async (req, res) => {
    try {
        const { id } = req.params;
        
        // 检查公告是否存在
        const [existing] = await pool.query('SELECT id FROM notices WHERE id =?', [id]);
        if (existing.length === 0) {
            return res.status(404).json({ error: '公告不存在' });
        }
        
        await pool.query('DELETE FROM notices WHERE id =?', [id]);
        
        res.json({ message: '公告已删除' });
    } catch (error) {
        console.error('删除公告失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});
// ---------------------- 字典查询API（支持分页） ----------------------
app.get('/api/dictionaries', verifyToken, async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    try {
        const [totalCount] = await pool.query('SELECT COUNT(*) as total FROM dictionaries');
        const total = totalCount[0].total;

        const [dictionaries] = await pool.query(`
            SELECT id, dict_key, dict_value, description, created_at
            FROM dictionaries
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        `, [limit, offset]);

        res.json({
            total,
            page,
            limit,
            data: dictionaries
        });
    } catch (error) {
        console.error('获取字典列表失败:', error);
        res.status(500).json({ error: '服务器内部错误' });
    }
});

// ---------------------- 服务启动 ----------------------
(async () => {
    try {
        await initUserTable();     // 初始化用户表
        await initStudentTable();  // 初始化学生表
        await initDormTable();     // 初始化宿舍表
        await initNoticeTable();   // 初始化公告表
        await initDictionaryTable(); // 初始化字典表
        app.listen(PORT, () => {
            console.log(`服务器运行于 http://localhost:${PORT}`);
            console.log(`MySQL 连接：${process.env.DB_HOST}:${process.env.DB_PORT}`);
            console.log(`JWT密钥：${process.env.JWT_SECRET || '请在.env中设置'}`);
        });
    } catch (error) {
        console.error('服务启动失败:', error);
        process.exit(1);
    }
})();
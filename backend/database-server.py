#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
城市公共服务平台后端服务器
功能：处理用户注册、登录、健康检查等API请求
"""

import http.server
import socketserver
import json
import time
import os
from http import HTTPStatus

# 服务器端口
PORT = 3004

# 数据库文件路径
DB_FILE = "database.json"

# 示例用户数据
DEFAULT_USERS = [
    {
        "id": "1",
        "name": "演示用户",
        "phone": "13800138000",
        "password": "123456",
        "created_at": "2026-03-23T12:00:00Z"
    }
]

class DatabaseServer(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        """处理GET请求"""
        if self.path == '/api/health':
            self.send_response(HTTPStatus.OK)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': True,
                'message': '服务正常运行',
                'timestamp': '2026-03-23T12:00:00Z'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
        else:
            self.send_response(HTTPStatus.NOT_FOUND)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '接口不存在'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
    
    def do_POST(self):
        """处理POST请求"""
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
        except json.JSONDecodeError:
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '请求数据格式错误'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
            return
        
        if self.path == '/api/register':
            self.handle_register(data)
        elif self.path == '/api/login':
            self.handle_login(data)
        else:
            self.send_response(HTTPStatus.NOT_FOUND)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '接口不存在'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
    
    def do_OPTIONS(self):
        """处理OPTIONS请求，用于CORS预检"""
        self.send_response(HTTPStatus.OK)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()
    
    def handle_register(self, data):
        """处理用户注册"""
        # 验证请求数据
        if not data.get('name') or not data.get('phone') or not data.get('password'):
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '请填写所有必填字段'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
            return
        
        # 验证手机号格式
        phone = data['phone']
        if not self.is_valid_phone(phone):
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '手机号格式错误'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
            return
        
        # 验证密码长度
        password = data['password']
        if len(password) < 6:
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '密码长度至少6位'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
            return
        
        # 读取用户数据
        users = self.get_users()
        
        # 检查手机号是否已注册
        for user in users:
            if user['phone'] == phone:
                self.send_response(HTTPStatus.BAD_REQUEST)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                response = {
                    'success': False,
                    'message': '该手机号已被注册'
                }
                self.wfile.write(json.dumps(response).encode('utf-8'))
                return
        
        # 创建新用户
        new_user = {
            'id': str(len(users) + 1),
            'name': data['name'],
            'phone': phone,
            'password': password,
            'created_at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
        }
        users.append(new_user)
        
        # 保存用户数据
        self.save_users(users)
        
        # 返回成功响应
        self.send_response(HTTPStatus.OK)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        response = {
            'success': True,
            'message': '注册成功',
            'user': {
                'id': new_user['id'],
                'name': new_user['name'],
                'phone': new_user['phone'],
                'created_at': new_user['created_at']
            }
        }
        self.wfile.write(json.dumps(response).encode('utf-8'))
    
    def handle_login(self, data):
        """处理用户登录"""
        # 验证请求数据
        if not data.get('phone') or not data.get('password'):
            self.send_response(HTTPStatus.BAD_REQUEST)
            self.send_header('Content-type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            response = {
                'success': False,
                'message': '请填写手机号和密码'
            }
            self.wfile.write(json.dumps(response).encode('utf-8'))
            return
        
        # 读取用户数据
        users = self.get_users()
        
        # 查找用户
        phone = data['phone']
        password = data['password']
        
        for user in users:
            if user['phone'] == phone and user['password'] == password:
                # 登录成功
                self.send_response(HTTPStatus.OK)
                self.send_header('Content-type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                response = {
                    'success': True,
                    'message': '登录成功',
                    'token': f'test-token-{int(time.time())}',
                    'user': {
                        'id': user['id'],
                        'name': user['name'],
                        'phone': user['phone'],
                        'created_at': user['created_at']
                    }
                }
                self.wfile.write(json.dumps(response).encode('utf-8'))
                return
        
        # 登录失败
        self.send_response(HTTPStatus.UNAUTHORIZED)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        response = {
            'success': False,
            'message': '手机号或密码错误'
        }
        self.wfile.write(json.dumps(response).encode('utf-8'))
    
    def get_users(self):
        """读取用户数据"""
        if os.path.exists(DB_FILE):
            try:
                with open(DB_FILE, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except:
                return DEFAULT_USERS
        else:
            return DEFAULT_USERS
    
    def save_users(self, users):
        """保存用户数据"""
        try:
            with open(DB_FILE, 'w', encoding='utf-8') as f:
                json.dump(users, f, ensure_ascii=False, indent=2)
        except:
            pass
    
    def is_valid_phone(self, phone):
        """验证手机号格式"""
        if len(phone) != 11:
            return False
        if not phone.isdigit():
            return False
        if not phone.startswith('1'):
            return False
        return True

if __name__ == "__main__":
    # 确保数据库文件存在
    if not os.path.exists(DB_FILE):
        try:
            with open(DB_FILE, 'w', encoding='utf-8') as f:
                json.dump(DEFAULT_USERS, f, ensure_ascii=False, indent=2)
            print("数据库文件已创建，包含默认用户")
        except:
            print("创建数据库文件失败")
    
    # 启动服务器
    with socketserver.TCPServer(('', PORT), DatabaseServer) as httpd:
        print(f"服务器运行在 http://localhost:{PORT}")
        print(f"健康检查: http://localhost:{PORT}/api/health")
        print(f"注册接口: http://localhost:{PORT}/api/register")
        print(f"登录接口: http://localhost:{PORT}/api/login")
        print("按 Ctrl+C 停止服务器")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器已停止")

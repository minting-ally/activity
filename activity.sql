/*
 Navicat Premium Data Transfer

 Source Server         : localHost
 Source Server Type    : MySQL
 Source Server Version : 80013
 Source Host           : localhost:3306
 Source Schema         : activity

 Target Server Type    : MySQL
 Target Server Version : 80013
 File Encoding         : 65001

 Date: 29/11/2025 15:11:37
*/

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table structure for t_activity
-- ----------------------------
DROP TABLE IF EXISTS `t_activity`;
CREATE TABLE `t_activity`  (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `activity_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '活动名称',
  `activity_type` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '活动类型',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '描述',
  `activity_max_count` int(11) NULL DEFAULT NULL COMMENT '活动最大人数',
  `longitude` decimal(16, 8) NULL DEFAULT NULL COMMENT '经度',
  `latitude` decimal(16, 8) NULL DEFAULT NULL COMMENT '纬度',
  `location` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '位置',
  `create_by` int(11) NULL DEFAULT NULL COMMENT '创建人',
  `create_time` datetime NULL DEFAULT NULL COMMENT '创建时间',
  `apply_start_time` datetime NULL DEFAULT NULL COMMENT '报名开始时间',
  `apply_end_time` datetime NULL DEFAULT NULL COMMENT '报名结束时间',
  `audit_status` varchar(3) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '加入团队是否审核(0-否 1-是）',
  `hold_time` datetime NULL DEFAULT NULL COMMENT '举办时间',
  `check_in_distance` double NULL DEFAULT NULL COMMENT '打卡距离(km)',
  `check_in_start_time` datetime NULL DEFAULT NULL COMMENT '签到开始时间',
  `check_in_end_time` datetime NULL DEFAULT NULL COMMENT '签到结束时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 12 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_activity
-- ----------------------------
INSERT INTO `t_activity` VALUES (5, '22222', 'sports', '2222222', 10, 112.45912700, 23.05277800, '222', 1, '2025-11-26 19:59:45', '2025-11-26 19:59:00', '2025-11-27 15:59:00', '1', '2025-11-27 19:59:00', 2, '2025-11-27 19:59:00', '2025-11-27 21:59:00');
INSERT INTO `t_activity` VALUES (6, '篮球比赛', 'sports', '12月1号下午举办篮球比赛，欢迎大家前来参加', 10, 113.37512900, 23.13440100, '广药体育馆', 1, '2025-11-26 22:00:18', '2025-11-27 00:00:00', '2025-11-29 15:59:00', '1', '2025-12-01 11:00:00', 3, '2025-12-01 11:00:00', '2025-12-02 15:00:00');
INSERT INTO `t_activity` VALUES (7, 'xxx讲座', 'lecture', '嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻嘻', 10, 113.37504000, 23.13443500, 'xxx礼堂', 1, '2025-11-26 22:21:20', '2025-11-26 22:20:00', '2025-11-27 15:59:00', '1', '2025-11-27 22:20:00', 2, '2025-11-27 22:20:00', '2025-11-27 23:20:00');
INSERT INTO `t_activity` VALUES (8, '2222222', 'game', '22222222', 10, 113.37598000, 23.13491200, '222222222', 1, '2025-11-26 22:49:53', '2025-11-26 22:49:00', '2025-11-27 15:59:00', '1', '2025-11-27 22:49:00', 2, '2025-11-27 22:49:00', '2025-11-30 06:49:00');
INSERT INTO `t_activity` VALUES (9, '测试签到', 'sports', '测试测试测试从', 10, 113.37529500, 23.13477800, 'xxxxx', 2, '2025-11-27 17:36:35', '2025-11-28 00:34:00', '2025-11-29 07:00:00', '1', '2025-11-28 01:00:00', 2, '2025-11-28 01:34:00', '2025-11-29 03:36:00');
INSERT INTO `t_activity` VALUES (10, '测试活动', 'other', '1111111', 10, 113.36954700, 23.13595000, '广药图书馆', 4, '2025-11-28 23:08:32', '2025-11-28 23:07:00', '2025-11-30 23:59:00', '1', '2025-11-30 23:07:00', 3, '2025-11-28 23:07:00', '2025-12-01 07:08:00');
INSERT INTO `t_activity` VALUES (11, '测试测试3333', 'lecture', '测试测试测试', 10, 113.37157400, 23.13569700, '踩踩踩踩踩踩此次测试', 5, '2025-11-28 23:15:33', '2025-11-28 23:14:00', '2025-11-30 23:59:00', '1', '2025-11-30 23:14:00', 3, '2025-11-28 23:14:00', '2025-12-01 07:15:00');

-- ----------------------------
-- Table structure for t_activity_user
-- ----------------------------
DROP TABLE IF EXISTS `t_activity_user`;
CREATE TABLE `t_activity_user`  (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `activity_id` int(11) NULL DEFAULT NULL COMMENT '活动id',
  `user_id` int(11) NULL DEFAULT NULL COMMENT '用户id',
  `create_time` datetime NULL DEFAULT NULL COMMENT '创建时间',
  `audit_state` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '审核状态（0-未审核 1-审核通过 2-审核不通过）',
  `audit_time` datetime NULL DEFAULT NULL COMMENT '审核时间',
  `apply_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '申请理由',
  `check_in_status` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '签到状态（0-未签到 1-已经签到）',
  `check_in_time` datetime NULL DEFAULT NULL COMMENT '签到时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 12 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_activity_user
-- ----------------------------
INSERT INTO `t_activity_user` VALUES (1, 6, 1, '2025-11-26 22:00:18', '1', '2025-11-26 22:00:18', NULL, '0', NULL);
INSERT INTO `t_activity_user` VALUES (2, 7, 1, '2025-11-26 22:21:20', '1', '2025-11-26 22:21:20', NULL, '0', NULL);
INSERT INTO `t_activity_user` VALUES (3, 8, 1, '2025-11-26 22:49:53', '1', '2025-11-26 22:49:53', NULL, '0', NULL);
INSERT INTO `t_activity_user` VALUES (5, 7, 2, '2025-11-27 11:20:31', '2', '2025-11-27 11:24:18', '11111111', '0', NULL);
INSERT INTO `t_activity_user` VALUES (6, 6, 2, '2025-11-27 11:33:03', '1', '2025-11-27 11:34:50', '参加篮球比赛的理由111111111', '0', NULL);
INSERT INTO `t_activity_user` VALUES (7, 9, 2, '2025-11-27 17:36:35', '1', '2025-11-27 17:36:35', NULL, '1', '2025-11-27 19:14:37');
INSERT INTO `t_activity_user` VALUES (8, 10, 4, '2025-11-28 23:08:32', '1', '2025-11-28 23:08:32', NULL, '1', '2025-11-28 23:10:37');
INSERT INTO `t_activity_user` VALUES (9, 6, 4, '2025-11-28 23:09:06', '1', '2025-11-28 23:09:52', '理由理由！！！！', '0', NULL);
INSERT INTO `t_activity_user` VALUES (10, 11, 5, '2025-11-28 23:15:33', '1', '2025-11-28 23:15:33', NULL, '1', '2025-11-28 23:18:35');
INSERT INTO `t_activity_user` VALUES (11, 6, 5, '2025-11-28 23:16:44', '1', '2025-11-28 23:17:26', '理由路由', '0', NULL);

-- ----------------------------
-- Table structure for t_message
-- ----------------------------
DROP TABLE IF EXISTS `t_message`;
CREATE TABLE `t_message`  (
  `id` int(20) NOT NULL AUTO_INCREMENT,
  `from_user` int(20) NOT NULL COMMENT '发送者',
  `to_user` int(20) NOT NULL COMMENT '接收者',
  `content` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL COMMENT '消息内容',
  `create_time` datetime NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 19 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_message
-- ----------------------------
INSERT INTO `t_message` VALUES (1, 1, 1, '11', '2025-11-28 06:16:05');
INSERT INTO `t_message` VALUES (2, 1, 1, '你好', '2025-11-28 06:18:51');
INSERT INTO `t_message` VALUES (3, 1, 1, 'hi', '2025-11-28 06:21:04');
INSERT INTO `t_message` VALUES (4, 1, 2, 'hi', '2025-11-28 06:40:49');
INSERT INTO `t_message` VALUES (5, 2, 1, '你好', '2025-11-28 06:41:55');
INSERT INTO `t_message` VALUES (6, 2, 1, '你好你好', '2025-11-28 06:48:59');
INSERT INTO `t_message` VALUES (7, 2, 1, 'hihi', '2025-11-28 07:05:00');
INSERT INTO `t_message` VALUES (8, 2, 1, '111', '2025-11-28 07:59:33');
INSERT INTO `t_message` VALUES (9, 2, 1, 'hihi', '2025-11-28 08:01:05');
INSERT INTO `t_message` VALUES (10, 2, 1, '2222', '2025-11-28 16:06:15');
INSERT INTO `t_message` VALUES (11, 2, 1, '8888', '2025-11-28 16:07:22');
INSERT INTO `t_message` VALUES (12, 2, 1, 'hi', '2025-11-28 16:17:10');
INSERT INTO `t_message` VALUES (13, 2, 1, 'hhho', '2025-11-28 17:12:05');
INSERT INTO `t_message` VALUES (14, 2, 1, '222', '2025-11-28 17:15:30');
INSERT INTO `t_message` VALUES (15, 1, 2, 'hh', '2025-11-28 17:21:32');
INSERT INTO `t_message` VALUES (16, 1, 2, '111', '2025-11-28 17:30:21');
INSERT INTO `t_message` VALUES (17, 1, 1, 'hello', '2025-11-28 23:12:07');
INSERT INTO `t_message` VALUES (18, 1, 1, '333', '2025-11-28 23:25:29');

-- ----------------------------
-- Table structure for t_team
-- ----------------------------
DROP TABLE IF EXISTS `t_team`;
CREATE TABLE `t_team`  (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `team_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '团队名称',
  `team_max_count` int(11) NULL DEFAULT NULL COMMENT '团队最大人数',
  `longitude` decimal(16, 8) NULL DEFAULT NULL COMMENT '经度',
  `latitude` decimal(16, 8) NULL DEFAULT NULL COMMENT '纬度',
  `location` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '位置',
  `description` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '描述',
  `create_by` int(11) NULL DEFAULT NULL COMMENT '创建人',
  `create_time` datetime NULL DEFAULT NULL COMMENT '创建时间',
  `team_tags` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '团队标签',
  `apply_start_time` datetime NULL DEFAULT NULL COMMENT '报名开始时间',
  `apply_end_time` datetime NULL DEFAULT NULL COMMENT '报名结束时间',
  `audit_status` varchar(3) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '加入团队是否审核(0-否 1-是）',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 5 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_team
-- ----------------------------
INSERT INTO `t_team` VALUES (1, '111', 11, 113.77180400, 23.15596900, '1111', '1111', 1, '2025-11-24 20:14:46', '11', '2025-11-24 05:12:00', '2025-11-30 08:12:00', '0');
INSERT INTO `t_team` VALUES (2, '篮协协会', 10, 116.77692200, 23.39630100, 'xxxxx图书馆', '篮球爱好者协会', 1, '2025-11-24 20:16:42', '篮球', '2025-11-25 06:16:00', '2025-11-30 06:16:00', '1');
INSERT INTO `t_team` VALUES (3, '足球协会', 10, 116.77846400, 23.39552100, 'xxx体育馆', '足球足球1111111', 1, '2025-11-25 01:25:20', '足球', '2025-11-19 09:25:00', '2025-11-30 09:25:00', '1');
INSERT INTO `t_team` VALUES (4, '测试团队', 5, 113.37614600, 23.13447700, '广州市天河区xxxx图书馆', '测试测试测试测试测试', 2, '2025-11-26 13:20:07', '测试，test', '2025-11-20 21:19:00', '2025-11-30 21:20:00', '1');

-- ----------------------------
-- Table structure for t_team_user
-- ----------------------------
DROP TABLE IF EXISTS `t_team_user`;
CREATE TABLE `t_team_user`  (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `team_id` int(11) NULL DEFAULT NULL COMMENT '团队id',
  `user_id` int(11) NULL DEFAULT NULL COMMENT '用户id',
  `audit_state` varchar(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '审核状态（0-未审核 1-审核通过 2-审核不通过）',
  `audit_time` datetime NULL DEFAULT NULL COMMENT '审核时间',
  `create_time` datetime NULL DEFAULT NULL COMMENT '加入时间',
  `apply_reason` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '申请理由',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 12 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_team_user
-- ----------------------------
INSERT INTO `t_team_user` VALUES (1, 3, 1, '1', '2025-11-25 01:25:20', '2025-11-25 01:25:20', NULL);
INSERT INTO `t_team_user` VALUES (2, 1, 1, '1', '2025-11-25 01:25:20', '2025-11-25 01:25:20', NULL);
INSERT INTO `t_team_user` VALUES (3, 2, 1, '2', '2025-11-28 23:17:36', '2025-11-25 01:25:20', NULL);
INSERT INTO `t_team_user` VALUES (6, 3, 2, '2', '2025-11-26 10:29:18', '2025-11-25 02:56:14', '我想加入xxxxxxx');
INSERT INTO `t_team_user` VALUES (7, 2, 2, '1', '2025-11-26 10:35:43', '2025-11-26 10:29:54', '我想加入xxxxx');
INSERT INTO `t_team_user` VALUES (8, 1, 2, '1', '2025-11-26 10:44:14', '2025-11-26 10:44:14', '111');
INSERT INTO `t_team_user` VALUES (9, 4, 2, '1', '2025-11-26 13:20:07', '2025-11-26 13:20:07', NULL);
INSERT INTO `t_team_user` VALUES (10, 1, 5, '1', '2025-11-28 23:16:58', '2025-11-28 23:16:58', '1111');
INSERT INTO `t_team_user` VALUES (11, 2, 5, '1', '2025-11-28 23:17:34', '2025-11-28 23:17:01', '1111');

-- ----------------------------
-- Table structure for t_user
-- ----------------------------
DROP TABLE IF EXISTS `t_user`;
CREATE TABLE `t_user`  (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_no` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '学号',
  `password` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '密码',
  `student_name` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '学生姓名',
  `avatar` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '头像',
  `faculty` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '院系',
  `class_no` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '班级',
  `phone` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '联系电话',
  `email` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '邮箱',
  `introduce` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '个人简介',
  `interests` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NULL DEFAULT NULL COMMENT '兴趣（个之间逗号隔开）',
  PRIMARY KEY (`id`) USING BTREE
) ENGINE = InnoDB AUTO_INCREMENT = 6 CHARACTER SET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci ROW_FORMAT = Dynamic;

-- ----------------------------
-- Records of t_user
-- ----------------------------
INSERT INTO `t_user` VALUES (1, '19205001', '123as456', '张三1', '/api/pics/e651f06bebf9486ba75bbb4ef8efc3bd.jpg', '计算机系', '计算机01班', '13585964758', '19205001@stu.edu.cn', '激动呼喊hi就年的飓风吧11', '音乐,电影,阅读');
INSERT INTO `t_user` VALUES (2, '19205002', '123aaa456', '李四', '/api/pics/d0cfdfa0f4094380b86d0c26aa1f70b3.png', '计算机系', '计算机01班', '13585964758', '19205002@stu.edu.cn', '11111111', '音乐');
INSERT INTO `t_user` VALUES (3, '19205003', '123as456', '王五', NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO `t_user` VALUES (4, '19205004', '123as456', '赵六', '/api/pics/50de8eecc5f642ada7f7d30a2e41e18c.png', '计算机系', '计算机01班', '13585964758', '19205002@stu.edu.cn', '11111', '创业,编程');
INSERT INTO `t_user` VALUES (5, '19205005', '123as456', '钱七', '/api/pics/981b58a1858b483793ddc6551ada0f52.png', 'xxxx', 'xxxx', '13585964758', '19205002@stu.edu.cn', 'xxxxx', '音乐,美食');

SET FOREIGN_KEY_CHECKS = 1;

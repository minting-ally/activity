package com.example.controller;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.bean.ResultDTO;
import com.example.entity.Activity;
import com.example.entity.ActivityUser;
import com.example.entity.User;
import com.example.service.IActivityService;
import com.example.service.IActivityUserService;
import com.example.service.IUserService;
import com.example.utils.ImageVerificationCode;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import javax.imageio.ImageIO;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;


@RestController
@RequestMapping("/user")
public class UserController {

    @Autowired
    IUserService userService;

    @Autowired
    IActivityService activityService;

    @Autowired
    IActivityUserService activityUserService;


    /**
     * 删除用户
     * @param userId
     * @return
     */
    @DeleteMapping("/removeUser/{userId}")
    public ResultDTO removeUser(@PathVariable("userId") int userId){
        userService.removeById(userId);
        return ResultDTO.success("删除成功");
    }

    /**
     * 查找用户信息
     * @param userId
     * @return
     */
    @GetMapping("/getUserInfo/{userId}")
    public ResultDTO getUserInfo(@PathVariable("userId") int userId){
        User user = userService.getById(userId);
        return ResultDTO.success(user);
    }

    /**
     * 获取用户统计数据
     * @param userId 用户ID
     * @return createdActivities, joinedActivities, completionRate
     */
    @GetMapping("/getUserStats/{userId}")
    public ResultDTO getUserStats(@PathVariable("userId") Integer userId) {
        if (userId == null) {
            return ResultDTO.error("用户ID不能为空");
        }

        long createdActivities = activityService.count(
                new LambdaQueryWrapper<Activity>().eq(Activity::getCreateBy, userId));

        long joinedActivities = activityUserService.count(
                new LambdaQueryWrapper<ActivityUser>()
                        .eq(ActivityUser::getUserId, userId)
                        .eq(ActivityUser::getAuditState, "1"));

        long checkedInActivities = activityUserService.count(
                new LambdaQueryWrapper<ActivityUser>()
                        .eq(ActivityUser::getUserId, userId)
                        .eq(ActivityUser::getAuditState, "1")
                        .eq(ActivityUser::getCheckInStatus, "1"));

        int completionRate = (joinedActivities == 0)
                ? 0
                : (int) Math.round((checkedInActivities * 100.0) / joinedActivities);

        Map<String, Object> stats = new HashMap<>();
        stats.put("createdActivities", createdActivities);
        stats.put("joinedActivities", joinedActivities);
        stats.put("completionRate", completionRate);
        stats.put("checkedInActivities", checkedInActivities);

        return ResultDTO.success(stats);
    }

    @PostMapping("/updateUser")
    public ResultDTO updateUser(@RequestBody User user){
        User user1 = userService.getOne(new LambdaQueryWrapper<User>()
                .eq(User::getStudentNo, user.getStudentNo()));
        if (user1 != null && user.getId() != user1.getId()){
            return ResultDTO.error("该学生学号已经注册！");
        }
        userService.updateById(user);
        return ResultDTO.success("修改成功");
    }

    /**
     * 修改密码
     * @param requestData 包含 userId, oldPassword, newPassword
     * @return
     */
    @PostMapping("/changePassword")
    public ResultDTO changePassword(@RequestBody Map<String, String> requestData) {
        String userIdStr = requestData.get("userId");
        String oldPassword = requestData.get("oldPassword");
        String newPassword = requestData.get("newPassword");

        // 参数验证
        if (userIdStr == null || userIdStr.isEmpty()) {
            return ResultDTO.error("用户ID不能为空");
        }
        if (oldPassword == null || oldPassword.isEmpty()) {
            return ResultDTO.error("旧密码不能为空");
        }
        if (newPassword == null || newPassword.isEmpty()) {
            return ResultDTO.error("新密码不能为空");
        }
        if (newPassword.length() < 6) {
            return ResultDTO.error("新密码长度不能少于6位");
        }

        try {
            Integer userId = Integer.parseInt(userIdStr);
            
            // 查询用户
            User user = userService.getById(userId);
            if (user == null) {
                return ResultDTO.error("用户不存在");
            }

            // 验证旧密码
            if (!oldPassword.equals(user.getPassword())) {
                return ResultDTO.error("旧密码错误");
            }

            // 检查新密码是否与旧密码相同
            if (oldPassword.equals(newPassword)) {
                return ResultDTO.error("新密码不能与旧密码相同");
            }

            // 更新密码
            user.setPassword(newPassword);
            userService.updateById(user);

            return ResultDTO.success("密码修改成功");
        } catch (NumberFormatException e) {
            return ResultDTO.error("用户ID格式错误");
        } catch (Exception e) {
            return ResultDTO.error("修改密码失败：" + e.getMessage());
        }
    }


    /**
     * 用户登录
     * @param user
     * @return
     */
    @GetMapping("/login")
    public ResultDTO login(User user){
        User u = userService.login(user);
        if(u!=null)return ResultDTO.success(u);
        return ResultDTO.error("学号或密码错误");
    }

    /**
     * 注册
     * @param
     * @return
     */
    @PostMapping("/regist")
    public ResultDTO regist(@RequestBody User user){
        User user1 = userService.getOne(new LambdaQueryWrapper<User>()
                .eq(User::getStudentNo, user.getStudentNo()));
        if (user1 != null){
            return ResultDTO.error("该学生学号已经注册！");
        }
        userService.save(user);
        return ResultDTO.success("注册成功！");
    }

    /**
     * 获取验证码
     * @param request
     * @param response
     * @throws IOException
     */
    @RequestMapping("/getCode")
    public void verifyCode(HttpServletRequest request, HttpServletResponse response) throws IOException {
        ImageVerificationCode verificationCode = new ImageVerificationCode();
        BufferedImage image = verificationCode.getImage();
        //session.setAttribute("code", verificationCode.getText());
        response.setHeader("code",verificationCode.getText());
        // 禁止图像缓存
        response.setHeader("Pragma", "no-cache");
        response.setHeader("Cache-Control", "no-cache");
        response.setDateHeader("Expires", 0);
        response.setContentType("image/jpeg");
        ImageIO.write(image, "JPEG", response.getOutputStream());
    }

}

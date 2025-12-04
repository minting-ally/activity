package com.example.controller;


import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.example.bean.ResultDTO;
import com.example.entity.Activity;
import com.example.entity.ActivityUser;
import com.example.service.IActivityService;
import com.example.service.IActivityUserService;
import com.example.service.IUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import org.springframework.stereotype.Controller;

import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * <p>
 *  前端控制器
 * </p>
 *
 * @author 
 * @since 2025-11-27
 */
@RestController
@RequestMapping("/activityUser")
public class ActivityUserController {

    @Autowired
    IActivityUserService activityUserService;
    @Autowired
    IActivityService activityService;
    @Autowired
    IUserService userService;


    /**
     * 申请加入活动
     * @param activityUser
     * @return
     */
    @PostMapping("/join")
    public ResultDTO joinActivity(@RequestBody ActivityUser activityUser){
        Activity activity = activityService.getById(activityUser.getActivityId());
        if (activity == null) {
            return ResultDTO.error("活动不存在");
        }
        
        activityUser.setCreateTime(new Date());
        activityUser.setCheckInStatus("0");
        activityUser.setAuditState("0");
        if (activity.getAuditStatus().equals("0")){ //无需审核
            activityUser.setAuditState("1");
            activityUser.setAuditTime(new Date());
        }
        activityUserService.save(activityUser);
        return ResultDTO.success("申请成功");
    }

    /**
     * 获取我该审核的数据
     * @param userId
     * @param auditState
     * @return
     */
    @GetMapping("/getMyAuditList")
    public ResultDTO getMyAuditList(Integer userId, String auditState){
        // 获取我创建的活动ID列表
        List<Activity> myActivities = activityService.list(new LambdaQueryWrapper<Activity>()
                .eq(Activity::getCreateBy, userId));
        
        if (myActivities.isEmpty()) {
            return ResultDTO.success(Collections.emptyList());
        }
        
        List<Integer> activityIds = myActivities.stream()
                .map(Activity::getId)
                .collect(Collectors.toList());
        
        // 获取这些活动的申请列表
        List<ActivityUser> list = activityUserService.list(new LambdaQueryWrapper<ActivityUser>()
                .in(ActivityUser::getActivityId, activityIds)
                .eq(ActivityUser::getAuditState, auditState));

        list.forEach(activityUser -> {
            activityUser.setActivityName(activityService.getById(activityUser.getActivityId()).getActivityName());
            activityUser.setUserName(userService.getById(activityUser.getUserId()).getStudentName());
        });
        
        return ResultDTO.success(list);
    }


    /**
     * 活动加入审核
     * @param activityUser
     * @return
     */
    @PostMapping("/audit")
    public ResultDTO audit(@RequestBody ActivityUser activityUser){
        activityUserService.update(new LambdaUpdateWrapper<ActivityUser>()
                .eq(ActivityUser::getId, activityUser.getId())
                .set(ActivityUser::getAuditTime, new Date())
                .set(ActivityUser::getAuditState, activityUser.getAuditState()));
        return ResultDTO.success("审核成功");
    }

    /**
     * 退出活动
     * @param userId
     * @param activityId
     * @return
     */
    @PostMapping("/quitActivity/{userId}/{activityId}")
    public ResultDTO quitActivity(@PathVariable("userId") Integer userId, @PathVariable("activityId") Integer activityId){
        activityUserService.remove(new LambdaQueryWrapper<ActivityUser>()
                .eq(ActivityUser::getUserId, userId)
                .eq(ActivityUser::getActivityId, activityId));
        return ResultDTO.success("退出成功");
    }

    /**
     * 获取我通过的活动
     * @param userId
     * @return
     */
    @GetMapping("/getMyPassActivity/{userId}")
    public ResultDTO getMyPassActivity(@PathVariable("userId") Integer userId){
        List<ActivityUser> list = activityUserService.list(new LambdaQueryWrapper<ActivityUser>()
                .eq(ActivityUser::getUserId, userId)
                .eq(ActivityUser::getAuditState, "1"));
        Map<Integer, Activity> activityMap =
                activityService.list().stream().collect(Collectors.toMap(Activity::getId, Activity -> Activity));
        list.forEach(activityUser -> activityUser.setActivity(activityMap.get(activityUser.getActivityId())));
        return ResultDTO.success(list);
    }

    /**
     * 活动签到
     */
    @PostMapping("/checkIn")
    public ResultDTO checkIn(@RequestBody ActivityUser request){
        if (request.getActivityId() == null || request.getUserId() == null) {
            return ResultDTO.error("参数错误");
        }

        Activity activity = activityService.getById(request.getActivityId());
        if (activity == null) {
            return ResultDTO.error("活动不存在");
        }

        ActivityUser record = activityUserService.getOne(new LambdaQueryWrapper<ActivityUser>()
                .eq(ActivityUser::getActivityId, request.getActivityId())
                .eq(ActivityUser::getUserId, request.getUserId()));
        if (record == null) {
            return ResultDTO.error("未找到报名记录");
        }
        if (!"1".equals(record.getAuditState())) {
            return ResultDTO.error("仅审核通过的成员可签到");
        }
        if ("1".equals(record.getCheckInStatus())) {
            return ResultDTO.error("已签到，无需重复操作");
        }

        if (activity.getCheckInDistance() != null
                && activity.getCheckInDistance() > 0
                && activity.getLongitude() != null
                && activity.getLatitude() != null) {
            if (request.getLongitude() == null || request.getLatitude() == null) {
                return ResultDTO.error("获取位置失败，无法签到");
            }
            double distanceMeters = calculateDistance(
                    activity.getLatitude().doubleValue(),
                    activity.getLongitude().doubleValue(),
                    request.getLatitude(),
                    request.getLongitude()
            );
            double limitMeters = activity.getCheckInDistance() * 1000;
            if (distanceMeters > limitMeters) {
                return ResultDTO.error("未在签到范围内");
            }
        }

        record.setCheckInStatus("1");
        record.setCheckInTime(new Date());
        activityUserService.updateById(record);
        return ResultDTO.success("签到成功");
    }

    private double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        double radLat1 = Math.toRadians(lat1);
        double radLat2 = Math.toRadians(lat2);
        double a = radLat1 - radLat2;
        double b = Math.toRadians(lon1) - Math.toRadians(lon2);
        double s = 2 * Math.asin(Math.sqrt(Math.pow(Math.sin(a / 2), 2)
                + Math.cos(radLat1) * Math.cos(radLat2) * Math.pow(Math.sin(b / 2), 2)));
        return s * 6371000.0;
    }
}

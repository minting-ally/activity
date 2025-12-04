package com.example.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.entity.Activity;
import com.example.entity.ActivityUser;
import com.example.entity.User;
import com.example.mapper.ActivityUserMapper;
import com.example.service.IActivityService;
import com.example.service.IActivityUserService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.example.service.IUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * <p>
 *  服务实现类
 * </p>
 *
 * @author 
 * @since 2025-11-27
 */
@Service
public class ActivityUserServiceImpl extends ServiceImpl<ActivityUserMapper, ActivityUser> implements IActivityUserService {

    @Autowired
    IActivityUserService activityUserService;
    @Autowired
    IActivityService activityService;
    @Autowired
    IUserService userService;

    @Override
    public List<ActivityUser> getMyAuditList(Integer userId, String auditState) {
        List<Activity> myActivities = activityService.list(new LambdaQueryWrapper<Activity>()
                .eq(Activity::getCreateBy, userId));
        List<Integer> activityIds = myActivities.stream().map(Activity::getId).collect(Collectors.toList());
        if (activityIds.size() == 0) {
            return new ArrayList<>();
        }
        List<User> userList = userService.list();

        List<ActivityUser> list = activityUserService.list(new LambdaQueryWrapper<ActivityUser>()
                .in(ActivityUser::getActivityId, activityIds)
                .eq(ActivityUser::getAuditState, auditState));
        
        // 创建活动名称映射
        Map<Integer, String> activityNameMap = myActivities.stream()
                .collect(Collectors.toMap(Activity::getId, Activity::getActivityName));
        
        // 创建用户名称映射
        Map<Integer, String> userNameMap = userList.stream()
                .collect(Collectors.toMap(User::getId, User::getStudentName));
        
        list.forEach(item -> {
            String activityName = activityNameMap.get(item.getActivityId());
            item.setActivityName(activityName != null ? activityName : "未知活动");
            
            String userName = userNameMap.get(item.getUserId());
            item.setUserName(userName != null ? userName : "未知用户");
        });
        return list;
    }
}

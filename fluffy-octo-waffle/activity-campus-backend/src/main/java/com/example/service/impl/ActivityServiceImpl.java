package com.example.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.entity.Activity;
import com.example.entity.ActivityUser;
import com.example.entity.User;
import com.example.mapper.ActivityMapper;
import com.example.service.IActivityService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.example.service.IActivityUserService;
import com.example.service.IUserService;
import com.mysql.cj.util.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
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
public class ActivityServiceImpl extends ServiceImpl<ActivityMapper, Activity> implements IActivityService {

    @Autowired
    private ActivityMapper activityMapper;
    @Autowired
    private IActivityUserService activityUserService;
    @Autowired
    private IUserService userService;

    @Override
    public List<Activity> getAllActivity(String name, Integer userId) {
        // 1. 查询活动列表
        List<Activity> list = activityMapper.selectList(new LambdaQueryWrapper<Activity>()
                .like(!StringUtils.isNullOrEmpty(name), Activity::getActivityName, name));
        if (list.isEmpty()) {
            return Collections.emptyList();
        }
        // 2. 批量获取关联数据
        List<Integer> activityIds = list.stream().map(Activity::getId).collect(Collectors.toList());
        // 获取用户映射
        Map<Integer, User> userMap = userService.list().stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        // 获取相关活动的成员关系（只查询需要的活动）
        List<ActivityUser> activityUserList = activityUserService.list(
                new LambdaQueryWrapper<ActivityUser>().in(ActivityUser::getActivityId, activityIds)
        );

        // 3. 预计算统计数据
        Map<Integer, Long> activityUserCountMap = activityUserList.stream()
                .filter(activityUser -> "1".equals(activityUser.getAuditState())) // 只统计审核通过的成员
                .collect(Collectors.groupingBy(ActivityUser::getActivityId, Collectors.counting()));

        Map<Integer, Long> peddindActivityUserCountMap = activityUserList.stream()
                .filter(activityUser -> "0".equals(activityUser.getAuditState()))
                .collect(Collectors.groupingBy(ActivityUser::getActivityId, Collectors.counting()));

        // 按用户ID分组用户申请状态
        Map<Integer, Map<Integer, ActivityUser>> userActivityApplyMap = activityUserList.stream()
                .filter(activityUser -> activityUser.getUserId().equals(userId))
                .collect(Collectors.groupingBy(ActivityUser::getUserId,
                        Collectors.toMap(ActivityUser::getActivityId, Function.identity())));

        // 4. 填充活动信息
        list.forEach(activity -> fillActivityInfo(activity, userMap, activityUserCountMap,peddindActivityUserCountMap, userActivityApplyMap, userId));

        return list;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void create(Activity activity) {
        activity.setCreateTime(new Date());
        activityMapper.insert(activity);
        // 创建人加入活动
        ActivityUser activityUser = new ActivityUser();
        activityUser.setActivityId(activity.getId());
        activityUser.setUserId(activity.getCreateBy());
        activityUser.setCreateTime(new Date());
        activityUser.setAuditState("1");
        activityUser.setAuditTime(new Date());
        activityUserService.save(activityUser);
    }

    @Override
    public Activity getActivityDetail(Integer id) {
        // 1. 获取活动基本信息
        Activity activity = activityMapper.selectById(id);
        if (activity == null) {
            return null;
        }

        // 2. 获取活动成员信息（审核通过的成员）
        List<ActivityUser> activityUsers = activityUserService.list(new LambdaQueryWrapper<ActivityUser>()
                .eq(ActivityUser::getActivityId, id)
                .eq(ActivityUser::getAuditState, "1")); // "1"表示审核通过

        List<Integer> userIds = activityUsers.stream()
                .map(ActivityUser::getUserId)
                .collect(Collectors.toList());

        List<User> activityMembers = userIds.isEmpty() ?
                Collections.emptyList() :
                userService.list(new LambdaQueryWrapper<User>().in(User::getId, userIds));

        // 3. 获取创建者信息
        User creator = userService.getById(activity.getCreateBy());

        // 4. 获取待审核的申请列表
        List<ActivityUser> pendingApplications = activityUserService.list(
                new LambdaQueryWrapper<ActivityUser>()
                        .eq(ActivityUser::getActivityId, id)
                        .eq(ActivityUser::getAuditState, "0") // 待审核
        );

        List<Integer> pendingUserIds = pendingApplications.stream()
                .map(ActivityUser::getUserId)
                .collect(Collectors.toList());

        List<User> pendingUsers = pendingUserIds.isEmpty() ?
                Collections.emptyList() :
                userService.list(new LambdaQueryWrapper<User>().in(User::getId, pendingUserIds));
        //获取用户的签到状态
        activityMembers.forEach(item -> {
            ActivityUser activityUser1 = activityUsers.stream()
                    .filter(activityUser -> activityUser.getUserId() == item.getId()).findFirst().get();
            item.setCheckInStatus(activityUser1.getCheckInStatus());
        });

        // 5. 设置活动扩展信息
        activity.setActivityMembers(activityMembers);
        activity.setActivityCount(activityMembers.size());
        activity.setPendingMembers(pendingUsers);
        activity.setPendingCount(pendingUsers.size());

        if (creator != null) {
            activity.setCreateName(creator.getStudentName());
        }

        return activity;
    }

    @Override
    public List<Activity> getMyCreateActivity(Integer userId) {
        List<Activity> list = activityMapper.selectList(new LambdaQueryWrapper<Activity>()
                .eq(Activity::getCreateBy, userId)
                .orderByDesc(Activity::getCreateTime));
        
        // 统计每个活动的成员数量和待审核数量
        if (!list.isEmpty()) {
            List<Integer> activityIds = list.stream()
                    .map(Activity::getId)
                    .collect(Collectors.toList());
            
            // 统计已通过审核的成员数量
            List<ActivityUser> allActivityUsers = activityUserService.list(
                    new LambdaQueryWrapper<ActivityUser>()
                            .in(ActivityUser::getActivityId, activityIds)
                            .eq(ActivityUser::getAuditState, "1")
            );
            Map<Integer, Long> memberCountMap = allActivityUsers.stream()
                    .collect(Collectors.groupingBy(ActivityUser::getActivityId, Collectors.counting()));
            
            // 统计待审核数量
            List<ActivityUser> pendingUsers = activityUserService.list(
                    new LambdaQueryWrapper<ActivityUser>()
                            .in(ActivityUser::getActivityId, activityIds)
                            .eq(ActivityUser::getAuditState, "0")
            );
            Map<Integer, Long> pendingCountMap = pendingUsers.stream()
                    .collect(Collectors.groupingBy(ActivityUser::getActivityId, Collectors.counting()));
            
            // 设置活动信息
            list.forEach(activity -> {
                Long memberCount = memberCountMap.get(activity.getId());
                activity.setActivityCount(memberCount != null ? memberCount.intValue() : 0);
                
                Long pendingCount = pendingCountMap.get(activity.getId());
                activity.setPendingCount(pendingCount != null ? pendingCount.intValue() : 0);
            });
        }
        
        return list;
    }

    @Override
    public List<Activity> getMyJoinActivity(Integer userId, String auditState) {
        // 1. 获取我申请的活动ID列表及申请时间
        List<ActivityUser> myApplications = activityUserService.list(new LambdaQueryWrapper<ActivityUser>()
                .eq(ActivityUser::getUserId, userId)
                .eq(ActivityUser::getAuditState, auditState));

        if (myApplications.isEmpty()) {
            return Collections.emptyList();
        }

        List<Integer> activityIds = myApplications.stream()
                .map(ActivityUser::getActivityId)
                .distinct()
                .collect(Collectors.toList());

        // 创建申请时间映射（活动ID -> 申请时间）
        Map<Integer, Date> applyTimeMap = myApplications.stream()
                .collect(Collectors.toMap(
                        ActivityUser::getActivityId,
                        ActivityUser::getCreateTime,
                        (existing, replacement) -> existing // 如果有重复，保留第一个
                ));

        // 2. 获取活动列表（排除自己创建的活动）
        List<Activity> list = activityMapper.selectList(new LambdaQueryWrapper<Activity>()
                .in(Activity::getId, activityIds)
                .ne(Activity::getCreateBy, userId));

        if (list.isEmpty()) {
            return Collections.emptyList();
        }

        // 3. 获取所有相关活动的成员信息，用于统计人数
        List<ActivityUser> allActivityUsers = activityUserService.list(
                new LambdaQueryWrapper<ActivityUser>().in(ActivityUser::getActivityId, activityIds)
        );

        // 统计每个活动的成员数量（审核通过的）
        Map<Integer, Long> activityMemberCountMap = allActivityUsers.stream()
                .filter(activityUser -> "1".equals(activityUser.getAuditState())) // 只统计审核通过的成员
                .collect(Collectors.groupingBy(ActivityUser::getActivityId, Collectors.counting()));

        // 4. 获取创建者信息
        List<Integer> creatorIds = list.stream()
                .map(Activity::getCreateBy)
                .distinct()
                .collect(Collectors.toList());
        Map<Integer, User> creatorMap = userService.listByIds(creatorIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        // 5. 填充活动信息
        list.forEach(activity -> {
            // 设置活动人数
            Long memberCount = activityMemberCountMap.get(activity.getId());
            activity.setActivityCount(memberCount != null ? memberCount.intValue() : 0);

            // 设置我的申请时间
            Date applyTime = applyTimeMap.get(activity.getId());
            if (applyTime != null) {
                activity.setApplyTime(applyTime);
            }

            // 设置创建者姓名
            User creator = creatorMap.get(activity.getCreateBy());
            if (creator != null) {
                activity.setCreateName(creator.getStudentName());
            }
        });

        return list;
    }

    /**
     * 填充活动详细信息
     */
    private void fillActivityInfo(Activity activity, Map<Integer, User> userMap,
                                  Map<Integer, Long> activityUserCountMap,
                                  Map<Integer, Long> peddindActivityUserCountMap,
                                  Map<Integer, Map<Integer, ActivityUser>> userActivityApplyMap,
                                  Integer userId) {
        // 设置创建者姓名
        User creator = userMap.get(activity.getCreateBy());
        activity.setCreateName(creator != null ? creator.getStudentName() : "未知用户");

        // 设置活动人数
        Long count = activityUserCountMap.get(activity.getId());
        activity.setActivityCount(count != null ? count.intValue() : 0);

        // 设置待审核人数
        Long pendingCount = peddindActivityUserCountMap.get(activity.getId());
        activity.setPendingCount(pendingCount != null ? pendingCount.intValue() : 0);

        // 设置用户加入状态
        activity.setActivityJoinStatus(determineJoinStatus(activity, userActivityApplyMap, userId));
    }

    // 定义状态常量
    private static final String STATUS_CAN_APPLY = "0";
    private static final String STATUS_PENDING = "1";
    private static final String STATUS_JOINED = "2";
    private static final String STATUS_REJECTED = "3";
    private static final String STATUS_ACTIVITY_FULL = "4";

    private String determineJoinStatus(Activity activity, Map<Integer, Map<Integer, ActivityUser>> userActivityApplyMap, Integer userId) {
        Map<Integer, ActivityUser> userApplies = userActivityApplyMap.get(userId);
        if (userApplies != null) {
            ActivityUser userApply = userApplies.get(activity.getId());
            if (userApply != null) {
                String auditState = userApply.getAuditState();
                switch (auditState) {
                    case "0": return STATUS_PENDING;    // 审核中
                    case "1": return STATUS_JOINED;     // 已加入
                    case "2": return STATUS_REJECTED;   // 已拒绝
                    default: return STATUS_CAN_APPLY;   // 可申请
                }
            }
        }

        // 没有申请记录，检查活动是否已满
        return (activity.getActivityCount()+activity.getPendingCount()) >= activity.getActivityMaxCount() ? STATUS_ACTIVITY_FULL : STATUS_CAN_APPLY;
    }
}

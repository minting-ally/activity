package com.example.controller;


import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.bean.ResultDTO;
import com.example.entity.Team;
import com.example.entity.TeamUser;
import com.example.entity.User;
import com.example.service.ITeamService;
import com.example.service.ITeamUserService;
import com.example.service.IUserService;
import com.mysql.cj.util.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import org.springframework.stereotype.Controller;

import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * <p>
 *  前端控制器
 * </p>
 *
 * @author 
 * @since 2025-11-24
 */
@RestController
@RequestMapping("/team")
public class TeamController {

    @Autowired
    ITeamService teamService;
    @Autowired
    ITeamUserService teamUserService;
    @Autowired
    IUserService userService;


    /**
     * 新增团队
     * @param team
     * @return
     */
    @PostMapping("/add")
    public ResultDTO addTeam(@RequestBody Team team){
        teamService.addTeam(team);
        return ResultDTO.success("新增成功");
    }

    /**
     * 获取团队详情
     * @param id
     * @return
     */
    @GetMapping("/detail/{id}")
    public ResultDTO getTeamDetail(@PathVariable("id") Integer id){
        // 1. 获取团队基本信息
        Team team = teamService.getById(id);
        if (team == null) {
            return ResultDTO.error("团队不存在");
        }

        // 2. 获取团队成员信息（审核通过的成员）
        List<TeamUser> teamUsers = teamUserService.list(new LambdaQueryWrapper<TeamUser>()
                .eq(TeamUser::getTeamId, id)
                .eq(TeamUser::getAuditState, "1")); // 应该是"1"表示审核通过

        List<Integer> userIds = teamUsers.stream()
                .map(TeamUser::getUserId)
                .collect(Collectors.toList());

        List<User> teamMembers = userIds.isEmpty() ?
                Collections.emptyList() :
                userService.list(new LambdaQueryWrapper<User>().in(User::getId, userIds));

        // 3. 获取创建者信息
        User creator = userService.getById(team.getCreateBy());

        // 4. 获取待审核的申请列表
        List<TeamUser> pendingApplications = teamUserService.list(
                new LambdaQueryWrapper<TeamUser>()
                        .eq(TeamUser::getTeamId, id)
                        .eq(TeamUser::getAuditState, "0") // 待审核
        );

        List<Integer> pendingUserIds = pendingApplications.stream()
                .map(TeamUser::getUserId)
                .collect(Collectors.toList());

        List<User> pendingUsers = pendingUserIds.isEmpty() ?
                Collections.emptyList() :
                userService.list(new LambdaQueryWrapper<User>().in(User::getId, pendingUserIds));

        // 5. 设置团队扩展信息
        team.setTeamMembers(teamMembers);
        team.setTeamCount(teamMembers.size());
        team.setPendingMembers(pendingUsers);

        if (creator != null) {
            team.setCreateName(creator.getStudentName());
        }


        return ResultDTO.success(team);
    }

    /**
     * 获取所有的团队
     * @param name
     * @return
     */
    @GetMapping("/getAllTeam")
    public ResultDTO getAllTeam(String name,Integer userId){
        List<Team> list = teamService.getAllTeam(name,userId);
        return ResultDTO.success(list);
    }


    /**
     * 获取我创建的团队
     * @param userId
     * @return
     */
    @GetMapping("getMyCreateTeam")
    public ResultDTO getMyCreateTeam(Integer userId) {
        List<Team> list = teamService.getMyCreateTeam(userId);
        return ResultDTO.success(list);
    }


    /**
     * 获取我加入的团队（未审核/审核通过/审核不通过）
     * @param userId
     * @param auditState
     * @return
     */
    @GetMapping("getMyJoinTeam")
    public ResultDTO getMyJoinTeam(Integer userId, String auditState) {
        // 1. 获取我申请的团队ID列表及申请时间
        List<TeamUser> myApplications = teamUserService.list(new LambdaQueryWrapper<TeamUser>()
                .eq(TeamUser::getUserId, userId)
                .eq(TeamUser::getAuditState, auditState));

        if (myApplications.isEmpty()) {
            return ResultDTO.success(Collections.emptyList());
        }

        List<Integer> teamIds = myApplications.stream()
                .map(TeamUser::getTeamId)
                .distinct()
                .collect(Collectors.toList());

        // 创建申请时间映射（团队ID -> 申请时间）
        Map<Integer, Date> applyTimeMap = myApplications.stream()
                .collect(Collectors.toMap(
                        TeamUser::getTeamId,
                        TeamUser::getCreateTime,
                        (existing, replacement) -> existing // 如果有重复，保留第一个
                ));

        // 2. 获取团队列表（排除自己创建的团队）
        List<Team> list = teamService.list(new LambdaQueryWrapper<Team>()
                .in(Team::getId, teamIds)
                .ne(Team::getCreateBy, userId));

        if (list.isEmpty()) {
            return ResultDTO.success(Collections.emptyList());
        }

        // 3. 获取所有相关团队的成员信息，用于统计人数
        List<TeamUser> allTeamUsers = teamUserService.list(
                new LambdaQueryWrapper<TeamUser>().in(TeamUser::getTeamId, teamIds)
        );

        // 统计每个团队的成员数量（审核通过的）
        Map<Integer, Long> teamMemberCountMap = allTeamUsers.stream()
                .filter(teamUser -> "1".equals(teamUser.getAuditState())) // 只统计审核通过的成员
                .collect(Collectors.groupingBy(TeamUser::getTeamId, Collectors.counting()));

        // 4. 获取创建者信息
        List<Integer> creatorIds = list.stream()
                .map(Team::getCreateBy)
                .distinct()
                .collect(Collectors.toList());
        Map<Integer, User> creatorMap = userService.listByIds(creatorIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        // 5. 填充团队信息
        list.forEach(team -> {
            // 设置团队人数
            Long memberCount = teamMemberCountMap.get(team.getId());
            team.setTeamCount(memberCount != null ? memberCount.intValue() : 0);

            // 设置我的申请时间
            Date applyTime = applyTimeMap.get(team.getId());
            if (applyTime != null) {
                team.setApplyTime(applyTime); // 需要在Team实体中添加这个字段
            }

            // 设置创建者姓名
            User creator = creatorMap.get(team.getCreateBy());
            if (creator != null) {
                team.setCreateName(creator.getStudentName());
            }

        });

        return ResultDTO.success(list);
    }





}

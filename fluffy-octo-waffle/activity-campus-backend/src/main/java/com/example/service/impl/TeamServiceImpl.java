package com.example.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.bean.ResultDTO;
import com.example.entity.Team;
import com.example.entity.TeamUser;
import com.example.entity.User;
import com.example.mapper.TeamMapper;
import com.example.service.ITeamService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.example.service.ITeamUserService;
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
 * @since 2025-11-24
 */
@Service
public class TeamServiceImpl extends ServiceImpl<TeamMapper, Team> implements ITeamService {

    @Autowired
    private ITeamUserService teamUserService;
    @Autowired
    private TeamMapper teamMapper;
    @Autowired
    private IUserService userService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public void addTeam(Team team) {
        team.setCreateTime(new Date());
        teamMapper.insert(team);
        //创建人加入团队
        TeamUser teamUser = new TeamUser();
        teamUser.setTeamId(team.getId());
        teamUser.setUserId(team.getCreateBy());
        teamUser.setAuditState("1");
        teamUser.setAuditTime(new Date());
        teamUser.setCreateTime(new Date());
        teamUserService.save(teamUser);
    }

    @Override
    public List<Team> getMyCreateTeam(Integer userId) {
        // 1. 查询我创建的团队列表
        List<Team> list = teamMapper.selectList(new LambdaQueryWrapper<Team>()
                .eq(Team::getCreateBy, userId));

        if (list.isEmpty()) {
            return Collections.emptyList();
        }

        // 2. 获取团队ID列表
        List<Integer> teamIds = list.stream().map(Team::getId).collect(Collectors.toList());

        // 3. 获取团队成员信息
        List<TeamUser> teamUserList = teamUserService.list(
                new LambdaQueryWrapper<TeamUser>().in(TeamUser::getTeamId, teamIds)
        );

        // 4. 统计每个团队的成员数量和待审核申请数量
        Map<Integer, Long> teamMemberCountMap = teamUserList.stream()
                .filter(teamUser -> "1".equals(teamUser.getAuditState())) // 排除已拒绝的
                .collect(Collectors.groupingBy(TeamUser::getTeamId, Collectors.counting()));

        Map<Integer, Long> teamPendingCountMap = teamUserList.stream()
                .filter(teamUser -> "0".equals(teamUser.getAuditState())) // 待审核的
                .collect(Collectors.groupingBy(TeamUser::getTeamId, Collectors.counting()));

        // 5. 填充团队信息
        list.forEach(team -> {
            // 设置团队成员数量
            Long memberCount = teamMemberCountMap.get(team.getId());
            team.setTeamCount(memberCount != null ? memberCount.intValue() : 0);

            // 设置待审核申请数量
            Long pendingCount = teamPendingCountMap.get(team.getId());
            team.setPendingCount(pendingCount != null ? pendingCount.intValue() : 0);
        });

        return list;
    }

    @Override
    public List<Team> getAllTeam(String name, Integer userId) {
        // 1. 查询团队列表
        List<Team> list = teamMapper.selectList(new LambdaQueryWrapper<Team>()
                .like(!StringUtils.isNullOrEmpty(name), Team::getTeamName, name));

        if (list.isEmpty()) {
            return Collections.emptyList();
        }

        // 2. 批量获取关联数据
        List<Integer> teamIds = list.stream().map(Team::getId).collect(Collectors.toList());

        // 获取用户映射
        Map<Integer, User> userMap = userService.list().stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        // 获取相关团队的成员关系（只查询需要的团队）
        List<TeamUser> teamUserList = teamUserService.list(
                new LambdaQueryWrapper<TeamUser>().in(TeamUser::getTeamId, teamIds)
        );

        // 3. 预计算统计数据
        Map<Integer, Long> teamUserCountMap = teamUserList.stream()
                .filter(teamUser -> "1".equals(teamUser.getAuditState()))
                .collect(Collectors.groupingBy(TeamUser::getTeamId, Collectors.counting()));

        Map<Integer, Long> peddingTeamUserCountMap = teamUserList.stream()
                .filter(teamUser -> "0".equals(teamUser.getAuditState()))
                .collect(Collectors.groupingBy(TeamUser::getTeamId, Collectors.counting()));

        // 按用户ID分组用户申请状态
        Map<Integer, Map<Integer, TeamUser>> userTeamApplyMap = teamUserList.stream()
                .filter(teamUser -> teamUser.getUserId().equals(userId))
                .collect(Collectors.groupingBy(TeamUser::getUserId,
                        Collectors.toMap(TeamUser::getTeamId, Function.identity())));

        // 4. 填充团队信息
        list.forEach(team -> fillTeamInfo(team, userMap, teamUserCountMap,peddingTeamUserCountMap, userTeamApplyMap, userId));

        return list;
    }



    /**
     * 填充团队详细信息
     */
    private void fillTeamInfo(Team team, Map<Integer, User> userMap,
                              Map<Integer, Long> teamUserCountMap,
                              Map<Integer, Long>  peddingTeamUserCountMap,
                              Map<Integer, Map<Integer, TeamUser>> userTeamApplyMap,
                              Integer userId) {
        // 设置创建者姓名
        User creator = userMap.get(team.getCreateBy());
        team.setCreateName(creator != null ? creator.getStudentName() : "未知用户");

        // 设置团队人数
        Long count = teamUserCountMap.get(team.getId());
        team.setTeamCount(count != null ? count.intValue() : 0);

        // 设置待审核人数
        Long peddingCount = peddingTeamUserCountMap.get(team.getId());
        team.setPendingCount(peddingCount != null ? peddingCount.intValue() : 0);

        // 设置用户加入状态
        team.setTeamJoinStatus(determineJoinStatus(team, userTeamApplyMap, userId));
    }

    // 定义状态常量
    private static final String STATUS_CAN_APPLY = "0";
    private static final String STATUS_PENDING = "1";
    private static final String STATUS_JOINED = "2";
    private static final String STATUS_REJECTED = "3";
    private static final String STATUS_TEAM_FULL = "4";

    private String determineJoinStatus(Team team, Map<Integer, Map<Integer, TeamUser>> userTeamApplyMap, Integer userId) {
        Map<Integer, TeamUser> userApplies = userTeamApplyMap.get(userId);
        if (userApplies != null) {
            TeamUser userApply = userApplies.get(team.getId());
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

        // 没有申请记录，检查团队是否已满
        return (team.getTeamCount() + team.getPendingCount()) >= team.getTeamMaxCount() ? STATUS_TEAM_FULL : STATUS_CAN_APPLY;
    }

}

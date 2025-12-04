package com.example.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.example.entity.Team;
import com.example.entity.TeamUser;
import com.example.entity.User;
import com.example.mapper.TeamUserMapper;
import com.example.service.ITeamService;
import com.example.service.ITeamUserService;
import com.baomidou.mybatisplus.extension.service.impl.ServiceImpl;
import com.example.service.IUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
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
public class TeamUserServiceImpl extends ServiceImpl<TeamUserMapper, TeamUser> implements ITeamUserService {

    @Autowired
    ITeamUserService teamUserService;
    @Autowired
    ITeamService teamService;
    @Autowired
    IUserService userService;

    @Override
    public List<TeamUser> getMyAuditList(Integer userId, String auditState) {
        List<Team> myTeams = teamService.list(new LambdaQueryWrapper<Team>()
                .eq(Team::getCreateBy, userId));
        List<Integer> teamIds = myTeams.stream().map(Team::getId).collect(Collectors.toList());
        if (teamIds.size() == 0) {
            return new ArrayList<>();
        }
        List<User> userList = userService.list();

        List<TeamUser> list = teamUserService.list(new LambdaQueryWrapper<TeamUser>()
                .in(TeamUser::getTeamId, teamIds)
                .eq(TeamUser::getAuditState, auditState));
        list.forEach(item -> {
            item.setTeamName(myTeams.stream().filter(team -> team.getId().equals(item.getTeamId())).findFirst().get().getTeamName());
            item.setUserName(userList.stream().filter(user -> user.getId().equals(item.getUserId())).findFirst().get().getStudentName());
        });
        return list;

    }
}

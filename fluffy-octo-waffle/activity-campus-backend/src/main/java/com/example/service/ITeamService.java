package com.example.service;

import com.example.entity.Team;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

/**
 * <p>
 *  服务类
 * </p>
 *
 * @author 
 * @since 2025-11-24
 */
public interface ITeamService extends IService<Team> {

    void addTeam(Team team);

    List<Team> getAllTeam(String name,Integer userId);

    List<Team> getMyCreateTeam(Integer userId);
}
